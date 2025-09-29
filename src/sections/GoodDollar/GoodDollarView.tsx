import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"
import { News } from "@/sections/GoodDollar/components/News/News"

import ClaimView from "./ClaimView"
import InviteView from "./components/Invite/InviteView"

export default function GoodDollarView() {
  return (
    <div className="h-full px-6 mt-[12px]">
      <Tabs>
        <Tab tabPage="gooddollar" tabId="claim">
          <ClaimView />
        </Tab>
        <Tab tabPage="gooddollar" tabId="inviteRewards">
          <InviteView />
        </Tab>
        <Tab tabPage="gooddollar" tabId="news">
          <News />
        </Tab>
      </Tabs>
    </div>
  )
}
