const PROMO_WELCOME_REWARD_STORAGE_KEY = "PROMO_WELCOME_REWARD_ELIGIBILITY"
let isEligible: boolean | undefined = undefined

export const setIsEligibleForWelcomeReward = (value: boolean) => {
  isEligible = value
  sessionStorage.setItem(
    PROMO_WELCOME_REWARD_STORAGE_KEY,
    JSON.stringify(value),
  )
}

export const isEligibleForWelcomeReward = () => {
  if (isEligible === undefined) {
    const value = sessionStorage.getItem(PROMO_WELCOME_REWARD_STORAGE_KEY)
    isEligible = value ? value === "true" : false
  }
  return isEligible
}
