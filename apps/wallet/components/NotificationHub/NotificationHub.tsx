import { SpringValue, useTransition } from "@react-spring/web"
import { FC, useMemo } from "react"
import {
  FaCircleCheck,
  FaCircleExclamation,
  FaCircleNotch,
  FaRegCircleXmark,
} from "react-icons/fa6"

import { Item, useNotificationHubContext } from "./NotificationHubContext"
import {
  NotificationButton,
  NotificationContainer,
  NotificationContent,
  NotificationLife,
  NotificationMessage,
} from "./styles"

export type NotificationHubProps = {
  config?: {
    tension: number
    friction: number
    precision: number
  }
  timeout?: number
}

type NotificationProps = {
  item: Item
  styles: object & { life: SpringValue<string> }
  cancel: () => unknown
}

const Notification: FC<NotificationProps> = ({
  item: { state, msg },
  styles: { life, ...style },
  cancel,
}) => {
  return (
    <NotificationMessage style={style}>
      <NotificationContent>
        {state === "pending" ? (
          <FaCircleNotch size={26} color={"blue"} className={"animate-spin"} />
        ) : state === "resolved" ? (
          <FaCircleCheck size={26} color={"cyan"} />
        ) : (
          <FaCircleExclamation size={26} color={"red"} />
        )}
        {msg}
        <NotificationButton onClick={cancel}>
          <FaRegCircleXmark color={"white"} size={26} />
        </NotificationButton>
        <NotificationLife style={{ right: life }} />
      </NotificationContent>
    </NotificationMessage>
  )
}

// Adopted from https://codesandbox.io/s/v1i1t?file=/src/App.tsx
// found via. https://www.react-spring.dev/examples
export function NotificationHub({
  config = { tension: 125, friction: 20, precision: 0.1 },
  timeout = 3000,
}: NotificationHubProps) {
  const { removeNotification, items: itemsMap } = useNotificationHubContext()
  const items = useMemo(() => Array.from(itemsMap.entries()), [itemsMap])

  const transitions = useTransition(items, {
    from: { opacity: 0, life: "100%" },
    keys: ([key]) => key,
    onRest: (animationResult, __, [key]) => {
      if (animationResult.value.life === "0%") {
        removeNotification(key)
      }
    },
    leave: [{ opacity: 0, height: 0 }],

    config:
      ([, item]) =>
      (key) => {
        return key === "life" && item.state !== "pending"
          ? { duration: timeout }
          : config
      },

    enter: () => async (next) => {
      await next({
        opacity: 1,
      })
    },

    update:
      ([, item]) =>
      async (next) => {
        if (item.state !== "pending") {
          await next({ life: "0%" })
        }
      },
  })

  return (
    <NotificationContainer>
      {transitions((styles, [key, item]) => (
        <Notification
          key={key}
          styles={styles}
          item={item}
          cancel={() => removeNotification(key)}
        />
      ))}
    </NotificationContainer>
  )
}
