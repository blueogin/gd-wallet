import { JsonRpcResponse, formatJsonRpcError } from "@json-rpc-tools/utils"
import WalletKit from "@reown/walletkit"
import { SignClientTypes } from "@walletconnect/types"
import {
  buildApprovedNamespaces,
  buildAuthObject,
  getSdkError,
  populateAuthPayload,
} from "@walletconnect/utils"

import { EIP155_CHAINS, EIP155_SIGNING_METHODS } from "../data/EIP155Data"
import { SOLANA_CHAINS, SOLANA_SIGNING_METHODS } from "../data/SolanaData"
import { openWalletConnectDialog } from "../store/walletConnectDialogStore"
import { getInternalChainId } from "../utils/HelperUtils"
import { WalletWrapper } from "../utils/WalletWrapper"
import { approveEIP155Request } from "./EIP155RequestHandlerUtil"
import { approveSolanaRequest } from "./SolanaRequestHandlerUtil"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"
import { AVAILABLE_CHAINS } from "@/chain/chains"
import { getChainProvider } from "@/chain/provider/provider"
import { ISigner } from "@/login/types"
import {
  getAppKitSessionValues,
  getUriFromStorage,
} from "@/utils/reownAppKitWrapper"

const getSupportedNamespaces = (signer: ISigner) => {
  const solanaChains: string[] = []
  const solanaAccounts: string[] = []
  for (const [internalChainId, walletConnectChainId] of SOLANA_CHAINS) {
    solanaChains.push(walletConnectChainId)
    const chain = AVAILABLE_CHAINS.get(internalChainId)
    if (!chain) {
      throw new Error(
        `Chain with id ${internalChainId} not found in AVAILABLE_CHAINS`,
      )
    }
    const address = signer[chain.family]?.address
    if (!address) {
      throw new Error(`Address for chain ${chain.name} not found in addresses`)
    }
    solanaAccounts.push(`${walletConnectChainId}:${address}`)
  }

  return {
    eip155: {
      chains: EIP155_CHAINS,
      methods: Object.values(EIP155_SIGNING_METHODS),
      events: ["accountsChanged", "chainChanged"],
      accounts: EIP155_CHAINS.map((chain) => `${chain}:${signer.EVM.address}`),
    },
    solana: {
      chains: solanaChains,
      methods: Object.values(SOLANA_SIGNING_METHODS),
      events: [],
      accounts: solanaAccounts,
    },
  }
}

export const setupListeners = (
  signer: ISigner,
  walletConnectInstance: WalletKit,
  refreshSessions: () => void,
) => {
  const evmWalletWrapper = new WalletWrapper(signer.EVM)
  const onSessionProposal = async (
    proposal: SignClientTypes.EventArguments["session_proposal"],
  ) => {
    const status = await openWalletConnectDialog({
      type: "sessionProposal",
      sessionProposal: proposal,
      acceptBtnText: "Approve",
      rejectBtnText: "Reject",
    })

    const chainIds: string[] = []
    const methods: string[] = []
    Object.values(proposal.params.requiredNamespaces).map((namespaces) => {
      chainIds.push(...(namespaces.chains ?? []))
      methods.push(...namespaces.methods)
    })
    Object.values(proposal.params.optionalNamespaces).map((namespaces) => {
      chainIds.push(...(namespaces.chains ?? []))
      methods.push(...namespaces.methods)
    })
    if (status === "accepted") {
      try {
        const approvedNamespaces = buildApprovedNamespaces({
          proposal: proposal.params,
          supportedNamespaces: getSupportedNamespaces(signer),
        })
        await walletConnectInstance.approveSession({
          id: proposal.id,
          namespaces: approvedNamespaces,
        })
      } catch (error) {
        openWalletConnectDialog({
          type: "error",
          errorText:
            error instanceof Error
              ? error.message
              : "An error occurred, please try again",
          acceptBtnText: "Ok",
        })
        captureEvent({
          type: AnalyticsEventTypes.WalletConnectSessionProposal,
          origin: proposal.verifyContext.verified.origin,
          chainIds,
          methods,
          response: "error",
        })
      }
      refreshSessions()
    } else {
      walletConnectInstance.rejectSession({
        id: proposal.id,
        reason: getSdkError("USER_REJECTED"),
      })
    }

    captureEvent({
      type: AnalyticsEventTypes.WalletConnectSessionProposal,
      origin: proposal.verifyContext.verified.origin,
      chainIds,
      methods,
      response: status === "accepted" ? "accepted" : "rejected",
    })
    closeWindowAfterWCRequestFullfilled()
  }

  const supportedMethods = new Map<string, "eip155" | "solana">()
  for (const method of Object.values(EIP155_SIGNING_METHODS)) {
    supportedMethods.set(method, "eip155")
  }
  for (const method of Object.values(SOLANA_SIGNING_METHODS)) {
    supportedMethods.set(method, "solana")
  }

  const onSessionRequest = async (
    requestEvent: SignClientTypes.EventArguments["session_request"],
  ) => {
    const { topic, params } = requestEvent
    const { request, chainId } = params

    let response: JsonRpcResponse<unknown> | undefined = undefined
    let responseStatus: "accepted" | "rejected" | "error" = "accepted"

    try {
      const type = supportedMethods.get(request.method)
      if (!type) {
        throw new Error(`The method ${request.method} is not supported`)
      }
      const status = await openWalletConnectDialog({
        type: "sessionRequest",
        acceptBtnText: "Approve",
        rejectBtnText: "Reject",
        sessionRequest: requestEvent,
      })
      if (status === "rejected") {
        responseStatus = "rejected"
        response = formatJsonRpcError(
          requestEvent.id,
          getSdkError("USER_REJECTED").message,
        )
        return
      }
      responseStatus = "accepted"
      switch (type) {
        case "eip155":
          response = await approveEIP155Request(evmWalletWrapper, requestEvent)
          break
        case "solana":
          const internalChainId = getInternalChainId(chainId)
          const chainProvider = getChainProvider(internalChainId)
          if (
            chainProvider.family === "SOLANA" ||
            chainProvider.family === "SOLANA_DEVNET"
          ) {
            const svmSigner = signer[chainProvider.family]
            if (svmSigner) {
              response = await approveSolanaRequest(svmSigner, requestEvent)
              break
            }
          }
          throw new Error(getSdkError("UNSUPPORTED_CHAINS").message)
      }
    } catch (error) {
      responseStatus = "error"
      const errorMessage =
        error instanceof Error ? error.message : "An error occurred"
      openWalletConnectDialog({
        type: "error",
        errorText: errorMessage,
        acceptBtnText: "Ok",
      })
      response = formatJsonRpcError(requestEvent.id, errorMessage)
    } finally {
      if (response) {
        walletConnectInstance.respondSessionRequest({
          topic,
          response,
        })
      }

      captureEvent({
        type: AnalyticsEventTypes.WalletConnectSessionRequest,
        method: request.method,
        chainId,
        response: responseStatus,
      })
      closeWindowAfterWCRequestFullfilled()
    }
  }

  const onSessionAuthenticate = async (
    authRequest: SignClientTypes.EventArguments["session_authenticate"],
  ) => {
    const authPayload = populateAuthPayload({
      authPayload: authRequest?.params?.authPayload,
      chains: EIP155_CHAINS,
      methods: Object.values(EIP155_SIGNING_METHODS),
    })

    const address = evmWalletWrapper.address
    const messagesToSign: { message: string; iss: string }[] = []
    authPayload.chains.forEach((chain) => {
      const iss = `${chain}:${address}`
      const message = walletConnectInstance.engine.signClient.formatAuthMessage(
        {
          request: authPayload,
          iss,
        },
      )
      messagesToSign.push({
        message,
        iss,
      })
    })

    const status = await openWalletConnectDialog({
      type: "generic",
      title: "Session Authenticate",
      bodyText:
        messagesToSign.length > 1
          ? `${messagesToSign.length} chains`
          : messagesToSign[0].message,
      acceptBtnText: "Approve",
      rejectBtnText: "Reject",
    })
    if (status === "accepted") {
      const signedAuths = []
      for (const message of messagesToSign) {
        const signature = await evmWalletWrapper.signMessage(message.message)
        const signedCacao = buildAuthObject(
          authPayload,
          {
            t: "eip191",
            s: signature,
          },
          message.iss,
        )
        signedAuths.push(signedCacao)
      }
      await walletConnectInstance.engine.signClient.approveSessionAuthenticate({
        id: authRequest.id,
        auths: signedAuths,
      })

      refreshSessions()
    } else {
      await walletConnectInstance.engine.signClient.rejectSessionAuthenticate({
        id: authRequest.id,
        reason: getSdkError("USER_REJECTED"),
      })
    }
    captureEvent({
      type: AnalyticsEventTypes.WalletConnectSessionAuthenticate,
      response: status === "accepted" ? "accepted" : "rejected",
    })
    closeWindowAfterWCRequestFullfilled()
  }

  const closeWindowAfterWCRequestFullfilled = () => {
    const uri = getUriFromStorage()
    const request = getAppKitSessionValues()

    if (uri || request) {
      if (window.opener && walletConnectInstance?.metadata) {
        window.opener.location.href = walletConnectInstance.metadata.url
      }
      window.close()
    }
  }

  const onPing = async () =>
    //requestEvent: SignClientTypes.EventArguments["session_ping"],
    {}
  //requestEvent: SignClientTypes.EventArguments["session_ping"],
  {
  }

  const onDelete = async () =>
    //requestEvent: SignClientTypes.EventArguments["session_delete"],
    {
      refreshSessions()
      captureEvent({
        type: AnalyticsEventTypes.WalletConnectSessionDeleted,
      })
    }
  //requestEvent: SignClientTypes.EventArguments["session_delete"],
  {
    refreshSessions()
    captureEvent({
      type: AnalyticsEventTypes.WalletConnectSessionDeleted,
    })
  }

  walletConnectInstance.on("session_proposal", onSessionProposal)
  walletConnectInstance.on("session_request", onSessionRequest)
  walletConnectInstance.on("session_authenticate", onSessionAuthenticate)
  walletConnectInstance.engine.signClient.events.on("session_ping", onPing)
  walletConnectInstance.on("session_delete", onDelete)

  return () => {
    walletConnectInstance.removeListener("session_proposal", onSessionProposal)
    walletConnectInstance.removeListener("session_request", onSessionRequest)
    walletConnectInstance.removeListener(
      "session_authenticate",
      onSessionAuthenticate,
    )
    walletConnectInstance.engine.signClient.events.removeListener(
      "session_ping",
      onPing,
    )
    walletConnectInstance.removeListener("session_delete", onDelete)
  }
}
