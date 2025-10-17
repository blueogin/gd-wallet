"use client"

import dynamic from "next/dynamic"

const ClaimView = dynamic(
  () => import("@/sections/GoodDollar/components/Claim/ClaimView"),
  { ssr: false },
)
const InviteView = dynamic(
  () => import("@/sections/GoodDollar/components/Invite/InviteView"),
  { ssr: false },
)

export const ClaimViewWrapper = () => <ClaimView />
export const InviteViewWrapper = () => <InviteView />
