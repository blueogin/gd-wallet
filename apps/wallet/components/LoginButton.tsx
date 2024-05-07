"use client"

import { ComponentProps, FC } from "react"
import { FaFacebook, FaGoogle, FaSms } from "react-icons/fa"

import logger, { es6Name } from "logger"
import { localeKey, useTranslation } from "translations"

import { config } from "../config"
import { PrimaryButton } from "./Form/Button/Button"
import {
  Captcha,
  usePKeyLogin,
  useTriggerTorusAggregateLogin,
  useTriggerTorusLogin,
} from "@/login"

const log = logger.child({ from: es6Name(import.meta.url) })

const { env, torus } = config
const { network, web3AuthClientId, providers, captchaKey } = torus

const saveLocaleToSession = (locale: string) => {
  window.sessionStorage.setItem(localeKey, locale)
}
export const EtoroLogin: FC<ComponentProps<typeof PrimaryButton>> = (props) => {
  const { translations } = useTranslation()
  return (
    <PrimaryButton
      {...props}
      onClick={() => log.info("etoro login")}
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
      <FaGoogle /> &nbsp; {translations.login.google}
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
      <FaFacebook /> &nbsp; {translations.login.facebook}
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
              <FaSms /> &nbsp; {translations.login.pwdless}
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
