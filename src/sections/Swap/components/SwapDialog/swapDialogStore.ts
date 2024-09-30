import { Route } from "@lifi/sdk"
import { proxy, subscribe } from "valtio"

type SwapDialog = {
  title: string
  route?: Route
  message?: string
  rejectBtnText?: string
  acceptBtnText?: string
  status: "pending" | "accepted" | "rejected"
  exiting?: boolean
}

export const swapDialogStore = proxy<SwapDialog>()

export const openSwapDialog = async (
  args: Omit<SwapDialog, "status" | "exiting">,
) => {
  Object.assign(swapDialogStore, {
    status: "pending",
    exiting: false,
    acceptBtnText: args.acceptBtnText,
    rejectBtnText: args.rejectBtnText,
    title: args.title,
    route: args.route,
    message: args.message,
  } satisfies SwapDialog)

  await new Promise((resolve) => {
    subscribe(swapDialogStore, () => {
      if (swapDialogStore.status !== "pending") {
        resolve(swapDialogStore)
      }
    })
  })

  return swapDialogStore.status as SwapDialog["status"]
}

export const updateSwapDialogStatus = async (status: SwapDialog["status"]) => {
  swapDialogStore.exiting = true
  await new Promise((resolve) => setTimeout(resolve, 200))
  swapDialogStore.status = status
}
