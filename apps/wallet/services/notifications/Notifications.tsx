"use client"

import {
  FaCircleCheck,
  FaCircleExclamation,
  FaCircleNotch,
  FaRegCircleXmark,
} from "react-icons/fa6"

import styles from "./styles.module.css"
import { useNotifications } from "./useNotifications"

export const Notifications = () => {
  const { notifications, removeNotification } = useNotifications()
  if (!notifications.length) return null

  return (
    <div className={styles.notificationsContainer}>
      {notifications.map((notification) => (
        <div
          key={notification.id}
          className={[
            styles.notificationItem,
            notification.closing && styles.notificationItemExiting,
          ].join(" ")}
        >
          {notification.status === "pending" && (
            <FaCircleNotch
              fill="blue"
              className={[
                styles.notificationIcon,
                styles.notificationSpinningIcon,
              ].join(" ")}
            />
          )}

          {notification.status === "success" && (
            <FaCircleCheck
              className={[styles.notificationIcon].join(" ")}
              fill="cyan"
            />
          )}
          {notification.status === "error" && (
            <FaCircleExclamation
              className={[styles.notificationIcon].join(" ")}
              fill="red"
            />
          )}

          <span className={styles.notificationMessage}>
            {notification.message}
          </span>
          <button onClick={() => removeNotification({ id: notification.id })}>
            <FaRegCircleXmark className={styles.notificationIcon} />
          </button>
          <area
            className={[
              notification.autoClose && styles.notificationProgressBar,
            ].join(" ")}
          />
        </div>
      ))}
    </div>
  )
}
