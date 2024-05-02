"use client"

import { ComponentType, FC, PropsWithChildren } from "react"

export const getDisplayName = <P,>(component: ComponentType<P>): string => {
  const { name, displayName } = component

  return displayName ?? name ?? "Component"
}

const getNestedDisplayName = (components: FC[], index: number): string => {
  const nestedContexts = components.slice(index)
  const componentNames = nestedContexts.map(getDisplayName)

  return componentNames.join("(") + ")".repeat(nestedContexts.length - 1)
}

export const throwContextMissing = (name: string) => () => {
  throw new Error(`${name} provider is missing`)
}

export const combineContexts = (
  ...components: FC<PropsWithChildren>[]
): FC<PropsWithChildren> => {
  return components.reduce((Parent, Current, index) => {
    const ComposedContext = ({ children }: PropsWithChildren): JSX.Element => (
      <Parent>
        <Current>{children}</Current>
      </Parent>
    )

    ComposedContext.displayName = getNestedDisplayName(components, index)
    return ComposedContext
  })
}
