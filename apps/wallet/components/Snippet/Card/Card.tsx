"use client"

import Image from "next/image"
import React, { ReactNode } from "react"

export type CardProps = {
  image?: string
  header?: string
  subheader?: string
  copyText?: string
  secondRowHeader?: string | ReactNode
  secondRow?: string | ReactNode
  onClickOptions?: () => void
}

export const Card = ({
  image,
  header,
  subheader,
  secondRowHeader,
  secondRow,
}: CardProps) => {
  return (
    <>
      <div className="bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to p-px relative rounded-2xl">
        <div className="flex bg-gradient-to-b from-goodwallet-gradient-from to-goodwallet-gradient-to blur-xl absolute -z-10 stick-to-parent" />
        <div className="flex flex-col p-5 rounded-2xl bg-black">
          <div className="flex flex-col gap-8">
            {/*first row*/}
            <div className="flex gap-3 justify-between">
              <div className="flex items-center gap-3">
                <div>
                  {image ? (
                    <Image
                      className="rounded-full"
                      alt={header ?? ""}
                      src={image}
                      unoptimized
                      placeholder="empty"
                      height={35}
                      width={35}
                    />
                  ) : (
                    <div className="rounded-full w-[35px] h-[35px]" />
                  )}
                </div>
                <div className="items-start">
                  <h5>{header}</h5>
                  <h6>{subheader}</h6>
                </div>
              </div>
            </div>

            {/*second row*/}
            <div className="flex gap-3 justify-between items-end">
              <div>
                <div className="text-4xl text-gradient-color">
                  {secondRowHeader}
                </div>
                <h4>{secondRow}</h4>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
