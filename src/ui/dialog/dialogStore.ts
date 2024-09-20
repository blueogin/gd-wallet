import { proxy, subscribe } from "valtio"

type Dialog = {
  title: string
  bodyText?: string
  imgSrc?: string
  imgCaption?: string
  rejectBtnText?: string
  acceptBtnText?: string
  status: "pending" | "accepted" | "rejected"
  exiting?: boolean
}

export const dialogStore = proxy<Dialog>()

export const openDialog = async (args: Omit<Dialog, "status" | "exiting">) => {
  Object.assign(dialogStore, {
    status: "pending",
    exiting: false,
    acceptBtnText: args.acceptBtnText,
    rejectBtnText: args.rejectBtnText,
    imgCaption: args.imgCaption,
    imgSrc: args.imgSrc,
    bodyText: args.bodyText,
    title: args.title,
  } satisfies Dialog)

  await new Promise((resolve) => {
    subscribe(dialogStore, () => {
      if (dialogStore.status !== "pending") {
        resolve(dialogStore)
      }
    })
  })

  return dialogStore.status as Dialog["status"]
}

export const updateStatus = async (status: Dialog["status"]) => {
  dialogStore.exiting = true
  await new Promise((resolve) => setTimeout(resolve, 200))
  dialogStore.status = status
}
