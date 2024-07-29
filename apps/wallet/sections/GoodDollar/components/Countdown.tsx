import { DateTime } from "luxon"
import React, { useEffect, useState } from "react"

import { zeroPad } from "@/components/Utils/format"

interface CountdownProps {
  nextClaim: Date
}

const Countdown: React.FC<CountdownProps> = ({ nextClaim }) => {
  const diffInSeconds = DateTime.fromJSDate(nextClaim).diff(
    DateTime.local(),
    "seconds",
  ).seconds
  const [timeLeft, setTimeLeft] = useState(Math.floor(diffInSeconds))

  useEffect(() => {
    const intervalId = setInterval(() => {
      setTimeLeft(timeLeft - 1)
    }, 1000)

    return () => {
      clearInterval(intervalId)
    }
  }, [nextClaim, timeLeft])

  function convertSecondsToTime(totalSeconds: number) {
    const hours = Math.floor(totalSeconds / 3600)
    const minutes = Math.floor((totalSeconds - hours * 3600) / 60)
    const seconds = totalSeconds - hours * 3600 - minutes * 60

    return `${zeroPad(hours)}:${zeroPad(minutes)}:${zeroPad(seconds)}`
  }

  return convertSecondsToTime(timeLeft)
}

export default Countdown
