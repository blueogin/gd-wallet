"use client"

import Link from "next/link"

import { useTranslation } from "translations"
import Image from "next/image"
import GoodDollarStack from "./GoodDollarStack.png"
import GoodDollarRain from "./GoodDollarRain.png"
import styles from "./styles.module.css"
import { useSessionContext } from "@/login"
import { useEffect } from "react"

export default function WelcomeRewards() {
  const { locale } = useTranslation()
  const { signer } = useSessionContext()

  useEffect(() => {
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = "auto"
    }
  }, [])

  return (
    <div className={styles.rewardsContainer}>
      <h1 className={styles.rewardsTitle}>Welcome to GoodWallet!</h1>

      <div className={styles.rewardsImgRainContainer}>
        <Image
          className={styles.rewardsImgRain}
          width={350}
          src={GoodDollarRain}
          alt="welcome-reward"
        />
      </div>

      <div className={styles.rewardsImgBox}>
        <Image width={150} src={GoodDollarStack} alt="welcome-reward" />

        <div className={styles.rewardsValueInfoBox}>
          <p className={styles.rewardsValueInfo}>You are eligible for</p>
          <h2 className={styles.rewardsValue}>200G$</h2>
        </div>
      </div>

      <div className={styles.rewardsTextBox}>
        <p className={styles.rewardsText}>
          To get you started with GoodWallet we&apos;ll add 200 G$ to your
          wallet balance once you&apos;ve claimed for the first time
        </p>
        <div className={styles.rewardsBtnBox}>
          <Link
            href={`/${locale}/${signer ? "gooddollar" : ""}`}
            className={styles.rewardsBtn}
          >
            Continue
          </Link>
        </div>
      </div>
    </div>
  )
}
