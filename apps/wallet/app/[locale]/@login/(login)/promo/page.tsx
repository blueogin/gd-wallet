"use client"

import { MdClose } from "react-icons/md"
import WelcomeRewards from "@/components/WelcomeRewards/WelcomeRewards"
import { isDeltaMobile } from "@/utils/getClientEnvironment"
import { postMessageToReactNative } from "@/utils/messageReactNative"

export default function Page() {
  return (
    <div className="h-screen flex items-center flex-col">
      <div className="cursor-pointer rounded-full fixed right-4 top-4">
        {isDeltaMobile() && (
          <div className="cursor-pointer rounded-full fixed right-4 top-4">
            <MdClose
              size={25}
              onClick={() =>
                postMessageToReactNative({ type: "EXIT_GOODWALLET_APP" })
              }
            />
          </div>
        )}
      </div>
      <WelcomeRewards />
    </div>
  )
}
