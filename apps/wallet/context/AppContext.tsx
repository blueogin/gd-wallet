"use client"

import BottomSheetProvider from "./BottomSheetContext"
import { combineContexts } from "./utils"
import { NotificationHubProvider } from "@/components/NotificationHub/NotificationHubContext"
import { SessionProvider } from "@/login"

const AppContextProvider = combineContexts(
  SessionProvider,
  NotificationHubProvider,
  BottomSheetProvider,
)

export default AppContextProvider
