"use client"

import { useLocalStorageValue } from "@react-hookz/web"
import Link from "next/link"
import { useEffect } from "react"
import { MdClose } from "react-icons/md"

import { useTranslation } from "translations"

import {
  EtoroLogin,
  FacebookLoginButton,
  GoogleLoginButton,
  PrivateKeyLoginButton,
  PwdlessLoginButton,
} from "./components/LoginButton"
import { config } from "@/config"
import { openDialog } from "@/ui/dialog/dialogStore"
import { isDeltaMobile } from "@/utils/getClientEnvironment"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function LoginView() {
  const { locale, translations } = useTranslation()
  const showWelcomeDialog = useLocalStorageValue<boolean>("ShowWelcomeDialog", {
    defaultValue: true,
  })
  const loginTranslations = translations.login
  const { etoro, google, facebook, pwless, testLogin } =
    config.enabledLoginOptions

  useEffect(() => {
    const showDialog = async () => {
      const dialogStatus = await openDialog({
        title: loginTranslations.dialog.title,
        bodyText: loginTranslations.dialog.body,
        acceptBtnText: loginTranslations.dialog.acceptBtnText,
      })
      if (dialogStatus === "accepted") {
        showWelcomeDialog.set(false)
      }
    }
    if (showWelcomeDialog.value) {
      showDialog()
    }
  }, [loginTranslations, showWelcomeDialog])

  return (
    <div className="h-dvh overflow-y-hidden">
      {isDeltaMobile() && (
        <div className="cursor-pointer rounded-full fixed right-4 top-4">
          <MdClose
            size={25}
            onClick={() =>
              postMessageToReactNative({ type: "EXIT_GOODWALLET_APP" })
            }
          />
        </div>
      )}
      <div className="flex flex-col m-6 justify-center h-full">
        <div className="relative">
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="bg-black p-px w-64 h-64 relative -z-9 rounded-full">
              <div className="bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to blur-xl absolute -z-10 stick-to-parent rounded-full" />
            </div>
          </div>
          <div className="flex flex-col relative z-0 gap-6">
            <h2 className="mb-6 text-center font-semibold">
              {loginTranslations.signinText}
            </h2>
            {etoro && <EtoroLogin />}
            {google && <GoogleLoginButton />}
            {facebook && <FacebookLoginButton />}
            {pwless && <PwdlessLoginButton />}
            {testLogin.enabled &&
              testLogin.masterSeed &&
              testLogin.userName && (
                <PrivateKeyLoginButton
                  lang={locale}
                  masterSeed={testLogin.masterSeed}
                  userName={testLogin.userName}
                  profileImage={testLogin.profileImage}
                />
              )}
          </div>
        </div>

        <div className="inset-x-16 pt-10 flex justify-center absolute bottom-[5%] w-full m-auto left-0">
          <h6 className="text-center max-w-[300px]">
            {loginTranslations.legalText.preText}{" "}
            <Link
              prefetch={false}
              href={{ pathname: `/${locale}/legal`, query: { tab: "terms" } }}
              scroll={false}
              className="text-white underline bold"
            >
              {loginTranslations.legalText.terms}
            </Link>{" "}
            {loginTranslations.legalText.midText}{" "}
            <Link
              prefetch={false}
              href={{ pathname: `/${locale}/legal`, query: { tab: "privacy" } }}
              scroll={false}
              className="text-white underline"
            >
              {loginTranslations.legalText.privacy}
            </Link>
          </h6>
        </div>
      </div>
    </div>
  )
}
