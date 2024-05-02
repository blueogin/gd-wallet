"use client"

import { useContext } from "react"

import { SessionContext } from "../context/SessionContext"

export const useSessionContext = () => useContext(SessionContext)
