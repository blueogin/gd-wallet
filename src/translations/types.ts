export type LoginTranslations = {
  signinText: string
  etoro: string
  google: string
  facebook: string
  pwdless: string
  legalText: {
    preText: string
    terms: string
    midText: string
    privacy: string
  }
  dialog: {
    title: string
    body: string
    acceptBtnText: string
  }
}

export type HomeTranslations = {
  send: string
  receive: string
  swap: string
  claim: string
  walletConnect: string
  deposit: string
  crypto: string
  news: string
  activity: string
  allTokens: string
  noActivity: string
}

export type GoodDollarTranslations = {
  title: string
  claim: string
  claimInitiated: (amount: string, chain: string) => string
  claimSucceeded: (amount: string, chain: string) => string
  claimFailed: (chain: string) => string
  whitelistRequired: string
  faceVerificationRequired: string
  verify: string
  privacyDisclaimer: string
  learnMore: string
  readyToClaim: string
  justALittleLonger: string
  moreG$Coming: string
  today: string
  claimersReceived: string
  outOf: string
  available: string
  G$Stats: string
  welcomeRewardDialog: {
    title: string
    bodyText: string
    acceptBtnText: string
  }
  insufficientGas: {
    title: string
    bodyText: string
  }
}

export type OptionsTranslations = {
  title: string
  evmAddress: string
  activityHistory: string
  support: string
  logout: string
  copyPublic: string
  copyPrivate: string
  copiedPublicKey: string
  copiedPrivateKey: string
  gotoGW1: string
  inviteFriends: string
  confirmation: string
  privateKeyExportDisclaimer: string
  legal: string
  welcomeReward: string
}

export type ReceiveTranslations = {
  title: string
  scan: string
}

export type SwapTranslations = {
  title: string
  selectBoxFromHeader: string
  selectBoxToHeader: string
  selectBoxFromPlaceholder: string
  selectBoxToPlaceholder: string
  amountInputBoxHeader: string
  amountInputBoxPlaceholder: string
  drawerPriceTag: string
  drawerBalanceTag: string
  routesReviewBtn: string
  routesSearchingTag: string
  routesNoRoutesTag: string
  routesSelectRouteTag: string
  swapDialog: {
    title: string
    acceptBtnText: string
    rejectBtnText: string
  }
  swapNotification: {
    swapInitiated: (formattedFromAmount: string, toSymbol: string) => string
    swapSucceeded: (formattedFromAmount: string, toSymbol: string) => string
    swapFailed: (formattedFromAmount: string, toSymbol: string) => string
  }
  errors: {
    originEqualsTarget: string
    invalidAmount: string
    originChainNotSupported: string
    targetChainNotSupported: string
    insufficientBalanceForGas: {
      title: string
      text: string
      seperator: string
    }
  }
}

export type InstallAppTranslations = {
  manual: {
    title: string
    bodyText: string
  }
  automatic: {
    title: string
    bodyText: string
  }
}

export type SendTranslations = {
  title: string
  next: string
  from: string
  to: string
  toPlaceholder: string
  loading: string
  invalidAddress: string
  recent: string
  titleAmount: string
  noTokens: string
  insufficientResourcesForGas: (unit: string) => string
  maxGasFee: string
  maxFeePerGas: string
  titleConfirmSend: string
  confirm: string
  error: string
  amount: string
  sendDisclaimer: string
  totalCost: string
  sending: string
  sendSuccess: string
  sendFailure: string
  availableFunds: string
  max: string
}

export type SupportTranslations = {
  title: string
  email: string
  emailPlaceholder: string
  feedback: string
  feedbackPlaceholder: string
  feedbackSent: string
  submit: string
}

export type InviteTranslations = {
  title: string
  reward: (amount: string) => string
  inviteeReward: (amount: string) => string
  how: string
  invite: string
  inviteCode: string
  inviteCodePlaceholder: string
  getReward: string
  totalRewards: string
  whoJoined: string
  friendReminder: string
  shareLink: string
  ensureSignup: string
  rewardReceival: string
  sponsoredBy: string
  joined: string
  pending: string
}

export type LegalTranslations = {
  title: string
  terms: string
  privacy: string
}

export type WelcomeRewardTranslations = {
  header: string
  eligibility: string
  description: (amount: string) => string
  continueButton: string
}

export type QrReaderTranslations = {
  cameraAccessDeniedTitle: string
  cameraAccessDeniedBody: string
}

export type WalletConnectTranslations = {
  scanQrCode: string
  wcUriName: string
  wcUriPlaceholder: string
  connectBtnText: string
  disconnectBtnText: string
  readyToConnectStatus: string
  connectedStatus: string
  errorTitle: string
}

// onboarding translations with multiple slides each slide has a title and a description

export type OnboardingTranslations = {
  slides: {
    title: string
    description: string
  }[]
}

export type TypedTranslations = {
  login: LoginTranslations
  home: HomeTranslations
  gooddollar: GoodDollarTranslations
  options: OptionsTranslations
  receive: ReceiveTranslations
  swap: SwapTranslations
  send: SendTranslations
  support: SupportTranslations
  invite: InviteTranslations
  legal: LegalTranslations
  welcomeReward: WelcomeRewardTranslations
  installApp: InstallAppTranslations
  qrReader: QrReaderTranslations
  walletConnect: WalletConnectTranslations
  onboarding: OnboardingTranslations
}
