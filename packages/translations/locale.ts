export const supportedLocales = ["en", "da"] as const
export const localeKey = "locale"

export type SupportedLocales = (typeof supportedLocales)[number]

export function isSupportedLocale(locale: string): locale is SupportedLocales {
  return (supportedLocales as ReadonlyArray<string>).includes(locale)
}
