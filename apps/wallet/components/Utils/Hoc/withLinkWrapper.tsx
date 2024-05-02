import Link from "next/link"
import { ComponentProps, ComponentType, FC, JSX } from "react"

import { getDisplayName } from "@/context/utils"

export const withLinkWrapper =
  (linkProps?: ComponentProps<typeof Link>) =>
  <P,>(WrappedComponent: ComponentType<P>) => {
    const { target = "_blank", ...restLinkProps } = linkProps ?? {}
    const wrappedDisplayName = getDisplayName(WrappedComponent)

    const ComponentWithLinkWrapper: FC<P & { url: string }> = ({
      url,
      ...restProps
    }) => {
      const componentJsx = (
        <WrappedComponent
          {...(restProps as unknown as JSX.IntrinsicAttributes & P)}
        />
      )

      return url ? (
        <Link {...restLinkProps} target={target} href={url}>
          {componentJsx}
        </Link>
      ) : (
        componentJsx
      )
    }

    ComponentWithLinkWrapper.displayName = `withLinkWrapper(${wrappedDisplayName})`
    return ComponentWithLinkWrapper
  }
