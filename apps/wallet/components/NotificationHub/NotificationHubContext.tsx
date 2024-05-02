"use client"

import { useMap } from "ahooks"
import { uniqueId } from "lodash"
import {
  FC,
  PropsWithChildren,
  createContext,
  useCallback,
  useContext,
} from "react"

import { throwContextMissing } from "@/context/utils"

export type NotificationStatus = "pending" | "resolved" | "rejected"

export type Item = {
  msg: string
  state: NotificationStatus
}

export type INotificationHubContext = {
  items: Map<string, Item>
  createNotification: (item: Item) => {
    updateNotification: (item: Item) => void
    removeNotification: () => void
  }
  removeNotification: (key: string) => void
}

const throwUserContextMissing = throwContextMissing("NotificationHubContext")

export const useNotificationHubContext = () =>
  useContext(NotificationHubContext)

export const NotificationHubContext = createContext<INotificationHubContext>({
  items: new Map(),
  createNotification: throwUserContextMissing,
  removeNotification: throwUserContextMissing,
})

export const NotificationHubProvider: FC<PropsWithChildren> = ({
  children,
}) => {
  const [items, { get, set, remove }] = useMap<string, Item>()

  const createNotification = useCallback(
    (item: Item) => {
      const id = uniqueId()
      set(id, item)
      return {
        updateNotification: (updateItem: Item) => {
          get(id) && set(id, updateItem)
        },
        removeNotification: () => remove(id),
      }
    },
    [get, set, remove],
  )

  return (
    <NotificationHubContext.Provider
      value={{
        items,
        createNotification,
        removeNotification: remove,
      }}
    >
      {children}
    </NotificationHubContext.Provider>
  )
}
