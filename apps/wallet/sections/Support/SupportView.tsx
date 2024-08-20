"use client"

import * as Sentry from "@sentry/nextjs"
import { ChangeEvent, useCallback, useState } from "react"

import { useTranslation } from "translations"

import { PrimaryButton } from "@/components/Form/Button/Button"
import { Input } from "@/components/Form/Input/Input"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"
import { useNotifications } from "@/ui/notifications/useNotifications"

const isValidEmail = (email: string) => {
  const regex = /^((?!\.)[\w\-_.]*[^.])(@\w+)(\.\w+(\.\w+)?[^.\W])$/
  return regex.test(email)
}

const isValidFeedback = (feedback: string) => feedback.trim().length > 0

export default function SupportView() {
  const { locale, translations } = useTranslation()
  const supportTranslations = translations.support
  setBottomSheetProps({ title: supportTranslations.title })

  const { signer } = useSessionContext()
  const { createNotification } = useNotifications()

  const gotoHome = useRouteTransition(`/${locale}`)

  const [email, setEmail] = useState("")
  const [feedback, setFeedback] = useState("")

  const submitUserFeedback = useCallback(() => {
    if (!signer) return
    if (!isValidEmail(email) || !isValidFeedback(feedback)) return

    const eventId = Sentry.captureMessage("User Feedback")
    const userFeedback = {
      event_id: eventId,
      name: signer.EVM.address,
      email: email,
      message: feedback,
    }
    Sentry.captureFeedback(userFeedback)

    createNotification({
      message: supportTranslations.feedbackSent,
      status: "success",
      autoClose: true,
    })
    gotoHome()
  }, [
    signer,
    email,
    feedback,
    createNotification,
    supportTranslations.feedbackSent,
    gotoHome,
  ])

  const onEmailChange = ({ target }: ChangeEvent<HTMLInputElement>) =>
    setEmail(target.value)

  const onFeedbackChange = ({ target }: ChangeEvent<HTMLTextAreaElement>) =>
    setFeedback(target.value)

  return (
    <div className="flex flex-col p-4 gap-y-5 h-full">
      <Input
        type="input"
        label={supportTranslations.email}
        value={email}
        placeholder={supportTranslations.emailPlaceholder}
        onChange={onEmailChange}
        isValid={isValidEmail(email)}
      />
      <Input
        type="textarea"
        label={supportTranslations.feedback}
        value={feedback}
        placeholder={supportTranslations.feedbackPlaceholder}
        onChange={onFeedbackChange}
      />
      <div className="mt-auto mb-5">
        <PrimaryButton
          loading={!signer}
          disabled={!isValidEmail(email) || !isValidFeedback(feedback)}
          onClick={submitUserFeedback}
        >
          {supportTranslations.submit}
        </PrimaryButton>
      </div>
    </div>
  )
}
