import { supportedLocales } from "translations"

export async function generateStaticParams() {
  return supportedLocales.map((locale) => ({ locale }))
}

export default function Page() {
  return <></>
}
