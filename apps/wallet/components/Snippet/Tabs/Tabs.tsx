"use client"

import React, { Children, useCallback, useMemo, useState } from "react"
import type { MouseEvent, PropsWithChildren, ReactElement } from "react"

type TabHeaderProps = {
  label: string
  disabled: boolean
  active: boolean
  onSelect: (tab: string) => unknown
}

export type TabsProps = PropsWithChildren

export type TabProps = PropsWithChildren<{
  label: string
  disabled?: boolean
  onSelect?: () => void
}>

const TabHeader = ({
  active = false,
  disabled = false,
  label,
  onSelect,
}: TabHeaderProps) => {
  const handleSelected = useCallback(
    (e: MouseEvent) => {
      if (disabled) {
        return
      }
      e.preventDefault()
      onSelect(label)
    },
    [label, onSelect, disabled],
  )

  return (
    <button
      className={`relative flex-1 font-extrabold ${
        active ? "text-base" : "text-gray-4"
      } py-2`}
      onClick={handleSelected}
    >
      <div
        className={`absolute bottom-0 left-0 w-full h-px ${
          active
            ? "bg-gradient-to-l from-goodwallet-gradient-from to-goodwallet-gradient-to"
            : ""
        }`}
      ></div>
      {label}
    </button>
  )
}

export const Tabs = ({ children }: TabsProps) => {
  const childrenArray = useMemo(
    () => Children.toArray(children) as ReactElement[],
    [children],
  )
  const [activeTab, setActiveTab] = useState(childrenArray[0]?.props?.label)

  const activeChild = useMemo(
    () => childrenArray.find(({ props }) => props.label === activeTab),
    [activeTab, childrenArray],
  )

  return (
    <div className="flex flex-col h-full">
      <div className="flex">
        {Children.map(children as ReactElement[], (child: ReactElement) => {
          const { label, disabled, onSelect } = child.props

          return (
            <TabHeader
              key={label}
              disabled={disabled}
              label={label}
              active={activeTab === label}
              onSelect={(tab) => {
                if (activeTab !== tab) {
                  setActiveTab(tab)
                  onSelect?.()
                }
              }}
            />
          )
        })}
      </div>
      <div className="py-4">{activeChild}</div>
    </div>
  )
}

export const Tab = ({ children }: TabProps) => children
