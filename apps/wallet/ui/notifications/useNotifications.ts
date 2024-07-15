import { proxy, useSnapshot } from "valtio"

type Notification = {
  id: string
  message?: string
  status?: "pending" | "success" | "error"
  autoClose?: boolean
  closing?: boolean
}

const store = proxy<Record<string, Notification>>({})

export const useNotifications = () => {
  const snap = useSnapshot(store)

  const createNotification = (
    args: Pick<Notification, "message" | "status" | "autoClose">,
  ) => {
    const id = Math.random().toString(36).substring(2, 9)
    store[id] = { id, ...args }
    if (args.autoClose) setAutoClose(id)
    return id
  }

  const updateNotification = (args: Omit<Notification, "closing">) => {
    if (args.autoClose) setAutoClose(args.id)
    store[args.id] = { ...store[args.id], ...args }
  }

  const removeNotification = async (args: Pick<Notification, "id">) => {
    if (args.id && store[args.id]) store[args.id].closing = true
    // Wait for the exit animation to finish
    await new Promise((resolve) => setTimeout(resolve, 500))
    delete store[args.id]
  }

  const setAutoClose = async (id: string) => {
    if (store[id]) store[id].autoClose = true
    // Wait for the closing animation to finish
    await new Promise((resolve) => setTimeout(resolve, 3000))
    removeNotification({ id })
  }

  return {
    notifications: Object.values(snap),
    createNotification,
    updateNotification,
    removeNotification,
  }
}
