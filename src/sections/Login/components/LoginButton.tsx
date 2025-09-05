"use client"

import type { ComponentProps, FC } from "react"
import { BsChatTextFill, BsFacebook, BsGoogle } from "react-icons/bs"

import { localeKey, useTranslation } from "translations"

import { PrimaryButton } from "@/components/Form/Button/Button"
import { config } from "@/config"
import {
  Captcha,
  useMPCLogin,
  usePKeyLogin,
  useTriggerTorusAggregateLogin,
  useTriggerTorusLogin,
} from "@/login"

const { env, torus } = config
const { network, web3AuthClientId, providers, captchaKey } = torus

const saveLocaleToSession = (locale: string) => {
  window.sessionStorage.setItem(localeKey, locale)
}
export const EtoroLogin: FC<ComponentProps<typeof PrimaryButton>> = (props) => {
  const { translations } = useTranslation()
  const login = useMPCLogin()
  return (
    <PrimaryButton
      {...props}
      onClick={login}
      className="flex rounded-full bg-gradient-to-r from-etoro-green-from to-etoro-green-to p-px"
      btnClassName="rounded-full px-6 w-full"
    >
      <span className="font-bold">{translations.login.etoro}</span>
    </PrimaryButton>
  )
}

export const GoogleLoginButton: FC<ComponentProps<typeof PrimaryButton>> = (
  props,
) => {
  const { locale, translations } = useTranslation()
  const onTriggerLogin = useTriggerTorusAggregateLogin(
    network,
    web3AuthClientId,
    providers.google,
  )

  return (
    <PrimaryButton
      {...props}
      onClick={() => {
        saveLocaleToSession(locale)
        onTriggerLogin()
      }}
    >
      <BsGoogle /> &nbsp; {translations.login.google}
    </PrimaryButton>
  )
}

export const FacebookLoginButton: FC<ComponentProps<typeof PrimaryButton>> = (
  props,
) => {
  const { locale, translations } = useTranslation()
  const onTriggerLogin = useTriggerTorusLogin(
    network,
    web3AuthClientId,
    providers.facebook,
  )

  return (
    <PrimaryButton
      {...props}
      onClick={() => {
        saveLocaleToSession(locale)
        onTriggerLogin()
      }}
    >
      <BsFacebook /> &nbsp; {translations.login.facebook}
    </PrimaryButton>
  )
}

export const PwdlessLoginButton: FC<ComponentProps<typeof PrimaryButton>> = (
  props,
) => {
  const { locale, translations } = useTranslation()
  const onCaptchaVerified = useTriggerTorusLogin(
    network,
    web3AuthClientId,
    providers.pwdless,
  )

  return (
    <div>
      <Captcha env={env} captchaKey={captchaKey} onVerified={onCaptchaVerified}>
        {({ launchCaptcha }) => {
          return (
            <PrimaryButton
              {...props}
              onClick={() => {
                saveLocaleToSession(locale)
                launchCaptcha()
              }}
            >
              <BsChatTextFill /> &nbsp; {translations.login.pwdless}
            </PrimaryButton>
          )
        }}
      </Captcha>
    </div>
  )
}

export const PrivateKeyLoginButton: FC<
  ComponentProps<typeof PrimaryButton> & {
    masterSeed: string
    userName: string
    profileImage: string
  }
> = ({ masterSeed, userName, profileImage, ...props }) => {
  const onClick = usePKeyLogin(masterSeed, userName, profileImage)

  return (
    <PrimaryButton {...props} onClick={onClick}>
      {" "}
      {userName}{" "}
    </PrimaryButton>
  )
}
