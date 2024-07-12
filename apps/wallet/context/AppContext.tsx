"use client"

import BottomSheetProvider from "./BottomSheetContext"
import { combineContexts } from "./utils"

const AppContextProvider = combineContexts(BottomSheetProvider)

export default AppContextProvider
