import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"

import { ActivityHistory } from "./ActivityHistory/ActivityHistory"
import { News } from "./News/News"
import { TokenList } from "./TokenList/TokenList"

export default function TabSection() {
  return (
    <div className="flex-1 px-6">
      <Tabs>
        <Tab tabPage="home" tabId="crypto">
          <TokenList />
        </Tab>
        <Tab tabPage="home" tabId="activity">
          <ActivityHistory />
        </Tab>
        <Tab tabPage="home" tabId="news">
          <News />
        </Tab>
      </Tabs>
    </div>
  )
}
