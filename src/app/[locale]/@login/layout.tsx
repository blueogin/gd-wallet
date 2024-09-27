"use client"

import { useDefaultLoginMethod } from "@/sections/Login/useDefaultLoginMethod"

export default function Layout({ children }: { children: React.ReactNode }) {
  useDefaultLoginMethod()

  return children
}
