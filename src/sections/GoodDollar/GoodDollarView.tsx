import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"

import { News } from "./components/News/News"
import { ClaimViewWrapper, InviteViewWrapper } from "./components/wrappers"

export default function GoodDollarView() {
  return (
    <div className="h-full px-6 mt-[12px]">
      <Tabs>
        <Tab tabPage="gooddollar" tabId="claim">
          <ClaimViewWrapper />
        </Tab>
        <Tab tabPage="gooddollar" tabId="inviteRewards">
          <InviteViewWrapper />
        </Tab>
        <Tab tabPage="gooddollar" tabId="news">
          <News />
        </Tab>
      </Tabs>
    </div>
  )
}
