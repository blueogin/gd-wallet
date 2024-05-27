"use client"

import BottomSheetProvider from "./BottomSheetContext"
import { combineContexts } from "./utils"
import { SessionProvider } from "@/login"

const AppContextProvider = combineContexts(SessionProvider, BottomSheetProvider)

export default AppContextProvider
