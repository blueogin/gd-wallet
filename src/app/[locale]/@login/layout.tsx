"use client"

import useLocalStoredInvCode from "@/sections/Invite/useLocalStoredInvCode"
import { useDefaultLoginMethod } from "@/sections/Login/useDefaultLoginMethod"

export default function Layout({ children }: { children: React.ReactNode }) {
  useDefaultLoginMethod()
  useLocalStoredInvCode()
  return children
}
