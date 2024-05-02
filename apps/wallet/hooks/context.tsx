"use client"

import { useContext } from "react"

import { BottomSheetContext } from "../context/BottomSheetContext"

export const useBottomSheetContext = () => useContext(BottomSheetContext)
