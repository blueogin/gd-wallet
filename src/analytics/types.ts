import type { ISigner } from "@/login/types"

export enum AnalyticsEventTypes {
  LoggedIn = "LoggedIn",
  LoggedOut = "LoggedOut",
  ReturnToDelta = "Return_To_Delta",
  CryptoTabSelected = "Crypto_Tab_Selected",
  ActivityHistoryTabSelected = "ActivityHistory_Tab_Selected",
  NewsTabSelected = "News_Tab_Selected",
  TermsOfUseTabSelected = "TermsOfUse_Tab_Selected",
  PrivacyPolicyTabSelected = "PrivacyPolicy_Tab_Selected",
  GoodDollarClaimSucceeded = "GoodDollar_Claim_Succeeded",
  GoodDollarClaimFailed = "GoodDollar_Claim_Failed",
  GoodDollarWhiteListTriggered = "GoodDollar_WhiteList_Triggered",
  GoodDollarWhitelistSynced = "GoodDollar_Whitelist_Synced",
  GoodDollarOneTimeRewardClaimSucceeded = "GoodDollar_One_Time_Reward_Claim_Succeeded",
  GoodDollarOneTimeRewardClaimFailed = "GoodDollar_One_Time_Reward_Claim_Failed",
  GoodDollarFaucetSucceeded = "GoodDollar_Faucet_Succeeded",
  GoodDollarFaucetFailed = "GoodDollar_Faucet_Failed",
  GoodDollarInviteRewardClaimSucceeded = "GoodDollar_Invite_Reward_Claim_Succeeded",
  GoodDollarInviteRewardClaimFailed = "GoodDollar_Invite_Reward_Claim_Failed",
  GoodDollarInviteJoinSucceeded = "GoodDollar_Invite_Reward_Join_Succeeded",
  GoodDollarInviteJoinFailed = "GoodDollar_Invite_Reward_Join_Failed",
  SendSucceeded = "Send_Succeeded",
  SendFailed = "Send_Failed",
  ReceiveQRCodeScanned = "Receive_QRCode_Scanned",
  ActivityHistoryFilter = "ActivityHistory_Filter",
  ActivityHistoryExpand = "ActivityHistory_Expand",
  NewsItemClicked = "News_Item_Clicked",
  PrivateKeyCopied = "PrivateKey_Copied",
  PublicKeyCopied = "PublicKey_Copied",
  AppInstalled = "App_Installed",
  WalletConnectSessionProposal = "WalletConnect_Session_Proposal",
  WalletConnectSessionRequest = "WalletConnect_Session_Request",
  WalletConnectSessionAuthenticate = "WalletConnect_Session_Authenticate",
  WalletConnectSessionDeleted = "WalletConnect_Session_Deleted",
  SwapSucceeded = "Swap_Succeeded",
  SwapFailed = "Swap_Failed",
  GotoOldGoodWallet = "Goto_Old_GoodWallet",
  GotoHelp = "Goto_Help",
  TorusLoginFailed = "Torus_Login_Failed",
  TokenBalanceError = "Token_Balance_Error",
  CurrencySelected = "Currency_Selected",
  TokensCacheUpdated = "Tokens_Cache_Update",
  TokensSavedPerChain = "Tokens_Saved_Per_Chain_LiFi",
  MoonPayTransactionCreated = "MoonPay_Transaction_Created",
  MoonPayTransactionCompleted = "MoonPay_Transaction_Completed",
}

export type ChainStats = {
  chainId: number
  numberOfTokens: number
}

export type AnalyticsEvent =
  | {
      type: AnalyticsEventTypes.LoggedIn
      authProvider: string
      sessionOrigin: string
      isDeltaMobile: boolean
      isPasskeyEnabled: boolean
      versionHash: string
      isPwa: boolean
    }
  | {
      type: AnalyticsEventTypes.LoggedOut
    }
  | {
      type: AnalyticsEventTypes.ReturnToDelta
    }
  | {
      type: AnalyticsEventTypes.CryptoTabSelected
    }
  | {
      type: AnalyticsEventTypes.ActivityHistoryTabSelected
    }
  | {
      type: AnalyticsEventTypes.NewsTabSelected
    }
  | {
      type: AnalyticsEventTypes.GoodDollarClaimSucceeded
      subType: "ubi" | "invite" | "welcome"
      chainId: number
      amount: number
      usdAmount: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarClaimFailed
      subType: "ubi" | "invite" | "welcome"
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarWhiteListTriggered
    }
  | {
      type: AnalyticsEventTypes.GoodDollarWhitelistSynced
      address: string
    }
  | {
      type: AnalyticsEventTypes.GoodDollarInviteJoinSucceeded
    }
  | {
      type: AnalyticsEventTypes.GoodDollarInviteJoinFailed
      reason: string
    }
  | {
      type: AnalyticsEventTypes.SendSucceeded
      chainId: number
      symbol: string
      amount: number
      usdAmount: number
      tokenAddress: string
    }
  | {
      type: AnalyticsEventTypes.SendFailed
      chainId: number
      symbol: string
      amount: number
      tokenAddress: string
    }
  | {
      type: AnalyticsEventTypes.ReceiveQRCodeScanned
      data: string
    }
  | {
      type: AnalyticsEventTypes.ActivityHistoryFilter
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.ActivityHistoryExpand
      txHash: string
    }
  | {
      type: AnalyticsEventTypes.NewsItemClicked
      url: string
    }
  | {
      type: AnalyticsEventTypes.PrivateKeyCopied
    }
  | {
      type: AnalyticsEventTypes.PublicKeyCopied
      family: keyof ISigner
    }
  | {
      type: AnalyticsEventTypes.TermsOfUseTabSelected
    }
  | {
      type: AnalyticsEventTypes.PrivacyPolicyTabSelected
    }
  | {
      type: AnalyticsEventTypes.AppInstalled
    }
  | {
      type: AnalyticsEventTypes.GoodDollarFaucetSucceeded
      subType: "topped_via_contract" | "topped_via_api"
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarFaucetFailed
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.WalletConnectSessionProposal
      origin: string
      chainIds: string[]
      methods: string[]
      response: "accepted" | "rejected" | "error"
    }
  | {
      type: AnalyticsEventTypes.WalletConnectSessionRequest
      method: string
      chainId: string
      response: "accepted" | "rejected" | "error"
    }
  | {
      type: AnalyticsEventTypes.WalletConnectSessionAuthenticate
      response: "accepted" | "rejected"
    }
  | {
      type: AnalyticsEventTypes.WalletConnectSessionDeleted
    }
  | {
      type: AnalyticsEventTypes.SwapSucceeded
      fromChainId: number
      toChainId: number
      fromTokenSymbol: string
      toTokenSymbol: string
      amount: string
      usdAmount: number
    }
  | {
      type: AnalyticsEventTypes.SwapFailed
      fromChainId: number
      toChainId: number
      fromTokenSymbol: string
      toTokenSymbol: string
      amount: string
      reason: string
    }
  | {
      type: AnalyticsEventTypes.GotoOldGoodWallet
    }
  | {
      type: AnalyticsEventTypes.GotoHelp
    }
  | {
      type: AnalyticsEventTypes.TorusLoginFailed
    }
  | {
      type: AnalyticsEventTypes.TokenBalanceError
      chainId: number
      reason: string
    }
  | {
      type: AnalyticsEventTypes.CurrencySelected
      currency: string
      previousCurrency: string
    }
  | {
      type: AnalyticsEventTypes.TokensCacheUpdated
    }
  | {
      type: AnalyticsEventTypes.TokensSavedPerChain
      chainsBefore: ChainStats[]
      chainsAfter: ChainStats[]
    }
  | {
      type: AnalyticsEventTypes.MoonPayTransactionCompleted
      baseCurrency: string
      baseCurrencyAmount: number
      cryptoPurchased: string
      cryptoPurchasedAmount: number
      moonPayFeeAmount: number
      networkFeeAmount: number
      id: string
    }
  | {
      type: AnalyticsEventTypes.MoonPayTransactionCreated
      baseCurrency: string
      baseCurrencyAmount: number
      id: string
    }
