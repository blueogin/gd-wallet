import { redirect } from "next/navigation"

import { useTranslation } from "translations"

export default function Default() {
  const { locale } = useTranslation()
  redirect(`/${locale}/send`)
}
