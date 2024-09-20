import { SignClientTypes } from "@walletconnect/types"
import {
  buildApprovedNamespaces,
  buildAuthObject,
  getSdkError,
  populateAuthPayload,
} from "@walletconnect/utils"
import Web3Wallet, { Web3WalletTypes } from "@walletconnect/web3wallet"

import { EVMSigner } from "ethers-utils"

import { EIP155_CHAINS, EIP155_SIGNING_METHODS } from "../data/EIP155Data"
import { openWalletConnectDialog } from "../store/walletConnectDialogStore"
import { WalletWrapper } from "../utils/WalletWrapper"
import {
  approveEIP155Request,
  rejectEIP155Request,
} from "./EIP155RequestHandlerUtil"
import { AnalyticsEventTypes } from "@/analytics/types"
import { captureEvent } from "@/analytics/useAnalytics"

const getSupportedNamespaces = (account: string) => ({
  eip155: {
    chains: EIP155_CHAINS,
    methods: Object.values(EIP155_SIGNING_METHODS),
    events: ["accountsChanged", "chainChanged"],
    accounts: EIP155_CHAINS.map((chain) => `${chain}:${account}`),
  },
})

export const setupListeners = (
  signer: EVMSigner,
  walletConnectInstance: Web3Wallet,
  refreshSessions: () => void,
) => {
  const wallet = new WalletWrapper(signer)

  const onSessionProposal = async (
    proposal: SignClientTypes.EventArguments["session_proposal"],
  ) => {
    const status = await openWalletConnectDialog({
      type: "sessionProposal",
      sessionProposal: proposal,
      acceptBtnText: "Approve",
      rejectBtnText: "Reject",
    })

    if (status === "accepted") {
      try {
        const approvedNamespaces = buildApprovedNamespaces({
          proposal: proposal.params,
          supportedNamespaces: getSupportedNamespaces(wallet.address),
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
          chainIds: proposal.params.requiredNamespaces.eip155?.chains ?? [],
          methods: proposal.params.requiredNamespaces.eip155?.methods ?? [],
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
      chainIds: proposal.params.requiredNamespaces.eip155?.chains ?? [],
      methods: proposal.params.requiredNamespaces.eip155?.methods ?? [],
      response: status === "accepted" ? "accepted" : "rejected",
    })
  }

  const onAuthRequest = async (request: Web3WalletTypes.AuthRequest) => {
    const address = wallet.address
    const iss = `did:pkh:eip155:1:${address}`
    const { params } = request
    const message = walletConnectInstance.formatMessage(
      params.cacaoPayload,
      iss,
    )
    const status = await openWalletConnectDialog({
      type: "authRequest",
      authRequest: request,
      acceptBtnText: "Approve",
      rejectBtnText: "Reject",
    })
    if (status === "accepted") {
      const signature = await wallet.signMessage(message)
      await walletConnectInstance.respondAuthRequest(
        {
          id: request.id,
          signature: {
            s: signature,
            t: "eip191",
          },
        },
        iss,
      )
    } else {
      await walletConnectInstance.respondAuthRequest(
        {
          id: request.id,
          error: getSdkError("USER_REJECTED"),
        },
        iss,
      )
    }
    captureEvent({
      type: AnalyticsEventTypes.WalletConnectAuthRequest,
      response: status === "accepted" ? "accepted" : "rejected",
    })
  }

  const onSessionRequest = async (
    requestEvent: SignClientTypes.EventArguments["session_request"],
  ) => {
    const { topic, params } = requestEvent
    const { request, chainId } = params
    let responseStatus: "accepted" | "rejected" | "error"
    switch (request.method) {
      case EIP155_SIGNING_METHODS.ETH_SIGN:
      case EIP155_SIGNING_METHODS.PERSONAL_SIGN:
      case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA:
      case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA_V3:
      case EIP155_SIGNING_METHODS.ETH_SIGN_TYPED_DATA_V4:
      case EIP155_SIGNING_METHODS.ETH_SEND_TRANSACTION:
      case EIP155_SIGNING_METHODS.ETH_SIGN_TRANSACTION:
        const status = await openWalletConnectDialog({
          type: "sessionRequest",
          acceptBtnText: "Approve",
          rejectBtnText: "Reject",
          sessionRequest: requestEvent,
        })
        const response =
          status === "accepted"
            ? await approveEIP155Request(wallet, requestEvent)
            : rejectEIP155Request(requestEvent)
        await walletConnectInstance.respondSessionRequest({
          topic,
          response,
        })
        responseStatus =
          status === "accepted"
            ? response.hasOwnProperty("error")
              ? "error"
              : "accepted"
            : "rejected"
        break

      default:
        await openWalletConnectDialog({
          type: "error",
          errorText: `The method ${request.method} is not supported`,
          acceptBtnText: "Ok",
        })
        responseStatus = "error"
        break
    }
    captureEvent({
      type: AnalyticsEventTypes.WalletConnectSessionRequest,
      method: request.method,
      chainId: chainId,
      response: responseStatus,
    })
  }

  const onSessionAuthenticate = async (
    authRequest: SignClientTypes.EventArguments["session_authenticate"],
  ) => {
    const authPayload = populateAuthPayload({
      authPayload: authRequest?.params?.authPayload,
      chains: EIP155_CHAINS,
      methods: Object.values(EIP155_SIGNING_METHODS),
    })

    const address = wallet.address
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
        const signature = await wallet.signMessage(message.message)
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
  }

  const onPing = async () =>
    //requestEvent: SignClientTypes.EventArguments["session_ping"],
    {}

  const onDelete = async () =>
    //requestEvent: SignClientTypes.EventArguments["session_delete"],
    {
      refreshSessions()
      captureEvent({
        type: AnalyticsEventTypes.WalletConnectSessionDeleted,
      })
    }

  walletConnectInstance.on("session_proposal", onSessionProposal)
  walletConnectInstance.on("auth_request", onAuthRequest)
  walletConnectInstance.on("session_request", onSessionRequest)
  walletConnectInstance.on("session_authenticate", onSessionAuthenticate)
  walletConnectInstance.engine.signClient.events.on("session_ping", onPing)
  walletConnectInstance.on("session_delete", onDelete)

  return () => {
    walletConnectInstance.removeListener("session_proposal", onSessionProposal)
    walletConnectInstance.removeListener("auth_request", onAuthRequest)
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
