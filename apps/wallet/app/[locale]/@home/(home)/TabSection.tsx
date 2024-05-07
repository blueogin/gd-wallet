import { ActivityHistory } from "@/components/ActivityHistory/ActivityHistory"
import { News } from "@/components/News/News"
import { Tab, Tabs } from "@/components/Snippet/Tabs/Tabs"
import { TokenList } from "@/components/TokenList/TokenList"

export default function TabSection() {
  return (
    <div className="flex-1 px-6">
      <Tabs>
        <Tab tabId="crypto">
          <TokenList />
        </Tab>
        <Tab tabId="activity">
          <ActivityHistory />
        </Tab>
        <Tab tabId="news">
          <News />
        </Tab>
      </Tabs>
    </div>
  )
}
