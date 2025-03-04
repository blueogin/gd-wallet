"use client"

import { Route } from "@lifi/sdk"
import Image from "next/image"
import React, { useState } from "react"
import { FaArrowRight } from "react-icons/fa"
import { FaCircleCheck, FaMoneyBills } from "react-icons/fa6"
import { GiStarGate } from "react-icons/gi"
import { IoMdTime } from "react-icons/io"
import { MdExpandCircleDown, MdOutlineLocalGasStation } from "react-icons/md"

import { formatUnits } from "ethers-utils"

import styles from "./RouteBox.module.css"
import { getChainName } from "@/chain/chains"
import { Questionmark } from "@/components/Icons"
import { formatValue } from "@/components/Utils/format"
import Typography from "@/ui/typography/Typography"

export const RouteBox = (props: {
  route: Route
  routeSelected?: boolean
  hideExpand?: boolean
  setSelectedRoute?: (route: Route) => void
}) => {
  const [expanded, setExpanded] = useState(props.hideExpand ?? false)
  const route = props.route

  const totalFormattedTime = React.useMemo(() => {
    const totalSeconds = route.steps
      .map(({ estimate }) => estimate.executionDuration)
      .reduce((total, duration) => total + duration, 0)
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = totalSeconds % 60
    return `${minutes ? `${minutes}m` : ""} ${seconds ? `${seconds}s` : ""}`
  }, [route.steps])

  const totalFee = React.useMemo(() => {
    return route.steps
      .flatMap((step) => step.estimate.feeCosts || [])
      .reduce((total, fee) => total + Number(fee.amountUSD), 0)
  }, [route.steps])

  if (!route) return null

  return (
    <div
      className={styles.routeBox}
      onClick={() => props.setSelectedRoute?.(route)}
      style={{
        borderColor: props.routeSelected
          ? "var(--color-blue)"
          : "var(--color-dark-grey)",
      }}
    >
      <div className={styles.boxHeader}>
        {route.tags?.includes("RECOMMENDED") ? (
          <Typography style="14-600" color="--color-blue">
            Recommended <FaCircleCheck size="14" />
          </Typography>
        ) : (
          <Typography style="14-600">Alternative</Typography>
        )}

        <MdExpandCircleDown
          size={24}
          onClick={(e) => {
            e.stopPropagation()
            setExpanded(!expanded)
          }}
          style={{
            opacity: props.hideExpand ? 0 : 1,
            transition: "transform 0.1s",
            transform: expanded ? "rotate(180deg)" : "rotate(0deg)",
            marginLeft: "auto",
            userSelect: "none",
          }}
        />
      </div>

      <div className={styles.symbolContainer}>
        <Image
          className="rounded-full"
          alt={route.toToken.symbol}
          src={route.toToken.logoURI ?? Questionmark}
          loader={({ src }) => src}
          unoptimized
          width={32}
          height={32}
        />
        <div className={styles.symbolBox}>
          <Typography style="24-600">
            {formatValue(formatUnits(route.toAmount, route.toToken.decimals), {
              symbol: route.toToken.symbol,
              precision: 2,
              useLargeNumberFormat: true,
              minimumFraction: 2,
              stripIfInteger: true,
            })}
          </Typography>

          <div style={{ display: "flex", gap: 4 }}>
            <Typography style="12-400" color="--color-grey">
              {formatValue(route.toAmountUSD, {
                currency: "USD",
              })}
            </Typography>
            <Typography style="12-400" color="--color-grey">
              {route.toToken.symbol} on {getChainName(route.toToken.chainId)}
            </Typography>
          </div>
        </div>
      </div>

      {expanded ? (
        <div className={styles.expandedBox}>
          {route.steps.map((step) => (
            <div key={step.id} className={styles.hopBox}>
              <div className={styles.hopIcon}>
                <GiStarGate size={16} />
                <Image
                  src={route.steps[0].toolDetails.logoURI ?? Questionmark}
                  loader={({ src }) => src}
                  style={{ borderRadius: "50%" }}
                  unoptimized
                  alt={route.fromToken.symbol}
                  width={32}
                  height={0}
                />
              </div>
              <div className={styles.hopDescription}>
                <Typography style="12-400" color="--color-grey">
                  {getChainName(step.action.fromChainId)} via{" "}
                  {route.steps[0].toolDetails.name}
                </Typography>
                <Typography style="12-400" color="--color-grey">
                  {formatValue(
                    formatUnits(
                      step.estimate.fromAmount,
                      step.action.fromToken.decimals,
                    ),
                    {
                      symbol: step.action.fromToken.symbol,
                      precision: 2,
                      useLargeNumberFormat: true,
                      minimumFraction: 2,
                      stripIfInteger: true,
                    },
                  )}
                  <FaArrowRight />
                  {formatValue(
                    formatUnits(
                      step.estimate.toAmount,
                      step.action.toToken.decimals,
                    ),
                    {
                      symbol: step.action.toToken.symbol,
                      precision: 2,
                      useLargeNumberFormat: true,
                      minimumFraction: 2,
                      stripIfInteger: true,
                    },
                  )}
                </Typography>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className={styles.boxFooter}>
        <div className={styles.footerItem}>
          <MdOutlineLocalGasStation size={20} color="grey" />
          <Typography style="14-600">
            {formatValue(Number(route.gasCostUSD), {
              currency: "USD",
            })}
          </Typography>
        </div>
        <div className={styles.footerItem}>
          <FaMoneyBills size={20} color="grey" />
          <Typography style="14-600">
            {totalFee
              ? formatValue(totalFee, {
                  currency: "USD",
                })
              : "No fee"}
          </Typography>
        </div>
        <div className={styles.footerItem}>
          <IoMdTime size={20} color="grey" />
          <Typography style="14-600">{totalFormattedTime}</Typography>
        </div>
      </div>
    </div>
  )
}
