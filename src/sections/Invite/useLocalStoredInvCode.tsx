import { useLocalStorageValue, useMountEffect } from "@react-hookz/web"
import { useSearchParams } from "next/navigation"

export default function useLocalStoredInvCode() {
  const searchParams = useSearchParams()
  const inviteCodeLocalStorage = useLocalStorageValue<string, string, true>(
    "inviteCode",
    {
      defaultValue: "",
    },
  )

  useMountEffect(() => {
    const inviteCode = searchParams.get("inviteCode")
    if (inviteCode) {
      inviteCodeLocalStorage.set(inviteCode)
    }
  })

  return {
    localStoredInvCode: inviteCodeLocalStorage.value,
    clearLocalStoredInvCode: () => inviteCodeLocalStorage.remove(),
  }
}
