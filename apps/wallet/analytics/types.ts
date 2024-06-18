export enum AnalyticsEventTypes {
  PageView = "$pageview",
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
  GoodDollarWhiteListed = "GoodDollar_WhiteListed",
  GoodDollarWhitelistSynced = "GoodDollar_Whitelist_Synced",
  GoodDollarOneTimeRewardClaimSucceeded = "GoodDollar_One_Time_Reward_Claim_Succeeded",
  GoodDollarOneTimeRewardClaimFailed = "GoodDollar_One_Time_Reward_Claim_Failed",
  SendSucceeded = "Send_Succeeded",
  SendFailed = "Send_Failed",
  ReceiveQRCodeScanned = "Receive_QRCode_Scanned",
  ActivityHistoryFilter = "ActivityHistory_Filter",
  ActivityHistoryExpand = "ActivityHistory_Expand",
  NewsItemClicked = "News_Item_Clicked",
  PrivateKeyCopied = "PrivateKey_Copied",
  PublicKeyCopied = "PublicKey_Copied",
}

export type AnalyticsEvent =
  | {
      type: AnalyticsEventTypes.PageView
      $current_url: string
      locale: string
    }
  | {
      type: AnalyticsEventTypes.LoggedIn
      authProvider: string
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
      chainId: number
      amount: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarClaimFailed
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarOneTimeRewardClaimSucceeded
      chainId: number
      amount: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarOneTimeRewardClaimFailed
      chainId: number
    }
  | {
      type: AnalyticsEventTypes.GoodDollarWhiteListed
    }
  | {
      type: AnalyticsEventTypes.GoodDollarWhitelistSynced
      address: string
    }
  | {
      type: AnalyticsEventTypes.SendSucceeded
      chainId: number
      symbol: string
      amount: number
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
    }
  | {
      type: AnalyticsEventTypes.TermsOfUseTabSelected
    }
  | {
      type: AnalyticsEventTypes.PrivacyPolicyTabSelected
    }

export type PostHogConfig = {
  apiKey: string
}
