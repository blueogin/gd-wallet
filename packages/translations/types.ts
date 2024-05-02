export type LoginTranslations = {
  signinText: string
  etoro: string
  google: string
  facebook: string
  pwdless: string
}

export type HomeTranslations = {
  send: string
  receive: string
  swap: string
  claim: string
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
  G$Fuse: string
  G$Celo: string
  justALittleLonger: string
  moreG$Coming: string
  today: string
  claimersReceived: string
  outOf: string
  available: string
  G$Stats: string
}

export type OptionsTranslations = {
  title: string
  evmAddress: string
  activityHistory: string
  manageDapps: string
  support: string
  logout: string
  copyPublic: string
  copyPrivate: string
  inviteFriends: string
  confirmation: string
  privateKeyExportDisclaimer: string
}

export type ReceiveTranslations = {
  title: string
  scan: string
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
  reward: string
  inviteeReward: string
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

export type TypedTranslations = {
  login: LoginTranslations
  home: HomeTranslations
  gooddollar: GoodDollarTranslations
  options: OptionsTranslations
  receive: ReceiveTranslations
  send: SendTranslations
  support: SupportTranslations
  invite: InviteTranslations
}
