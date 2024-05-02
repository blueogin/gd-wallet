"use client"

import * as Sentry from "@sentry/browser"
import { ChangeEvent, useCallback, useState } from "react"

import { useTranslation } from "translations"

import { PrimaryButton } from "@/components/Form/Button/Button"
import { Input } from "@/components/Form/Input/Input"
import { useNotificationHubContext } from "@/components/NotificationHub/NotificationHubContext"
import { useBottomSheetLayout } from "@/hooks/useBottomSheetLayout"
import { useRouteTransition } from "@/hooks/useRouteTransition"
import { useSessionContext } from "@/login"

const isValidEmail = (email: string) => {
  const regex = /^((?!\.)[\w\-_.]*[^.])(@\w+)(\.\w+(\.\w+)?[^.\W])$/
  return regex.test(email)
}

const isValidFeedback = (feedback: string) => feedback.trim().length > 0

export default function Page() {
  const { locale, translations } = useTranslation()
  const supportTranslations = translations.support
  useBottomSheetLayout({
    title: supportTranslations.title,
  })

  const { userName, address } = useSessionContext()
  const { createNotification } = useNotificationHubContext()

  const gotoHome = useRouteTransition(`/${locale}`)

  const [email, setEmail] = useState("")
  const [feedback, setFeedback] = useState("")

  const submitUserFeedback = useCallback(() => {
    if (!userName || !address) return
    if (!isValidEmail(email) || !isValidFeedback(feedback)) return

    const eventId = Sentry.captureMessage("User Feedback")
    const userFeedback = {
      event_id: eventId,
      name: userName,
      email: email,
      comments: feedback,
    }
    Sentry.captureUserFeedback(userFeedback)
    createNotification({
      msg: supportTranslations.feedbackSent,
      state: "resolved",
    })
    gotoHome()
  }, [
    userName,
    email,
    feedback,
    address,
    gotoHome,
    createNotification,
    supportTranslations,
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
          loading={!address || !userName}
          disabled={!isValidEmail(email) || !isValidFeedback(feedback)}
          onClick={submitUserFeedback}
        >
          {supportTranslations.submit}
        </PrimaryButton>
      </div>
    </div>
  )
}
