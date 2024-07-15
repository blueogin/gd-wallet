import { proxy, subscribe } from "valtio"

type Dialog = {
  title: string
  bodyText?: string
  rejectBtnText?: string
  acceptBtnText?: string
  status: "pending" | "accepted" | "rejected"
  exiting?: boolean
}

export const dialogStore = proxy<Dialog>()

export const openDialog = async (args: Omit<Dialog, "status" | "exiting">) => {
  Object.assign(dialogStore, {
    ...args,
    status: "pending",
    exiting: false,
  })

  await new Promise((resolve) => {
    subscribe(dialogStore, () => {
      dialogStore.status !== "pending" && resolve(dialogStore)
    })
  })

  return dialogStore.status as Dialog["status"]
}

export const updateStatus = async (status: Dialog["status"]) => {
  dialogStore.exiting = true
  await new Promise((resolve) => setTimeout(resolve, 200))
  dialogStore.status = status
}
