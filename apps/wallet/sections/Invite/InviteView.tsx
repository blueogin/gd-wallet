"use client"

import { trimEnd, upperFirst } from "lodash"
import Image from "next/image"
import React, { useState } from "react"
import { FaChevronUp } from "react-icons/fa"
import { GoClock } from "react-icons/go"
import { MdInfo } from "react-icons/md"
import { MdCheck } from "react-icons/md"

import { useTranslation } from "translations"

import { CopyButton, TextButton } from "@/components/Form/Button/Button"
import { Celo, Gift, Person } from "@/components/Icons"
import { GradientCircle } from "@/components/Misc/GradientCircle"
import { setBottomSheetProps } from "@/components/Snippet/BottomSheet/bottomSheetStore"
import { BottomSlider } from "@/components/Snippet/BottomSlider/BottomSlider"
import { Fallback } from "@/components/Snippet/Fallback"
import { useClipboardCopy } from "@/components/Utils/Hooks/useClipboardCopy"

export default function InviteView() {
  const { translations } = useTranslation()
  const inviteTranslations = translations.invite
  setBottomSheetProps({ title: inviteTranslations.title })

  const link = "www.goodwallet.com/123"

  const [copied, handleCopy] = useClipboardCopy(link)

  const [isOpen, setIsOpen] = useState(false)
  const [inputValue, setInputValue] = useState("")

  const invitees = [
    { address: "John Bob", status: inviteTranslations.joined },
    { address: "Bobby Olsen", status: inviteTranslations.pending },
  ]
  const totalEarned = "10"

  return (
    <Fallback>
      <div className="flex flex-col p-4 h-full gap-y-5 text-center">
        <div className="flex justify-center">
          <Image
            className="rounded-full"
            src={Gift}
            alt={"gift"}
            width={148.51}
            height={100}
          />
        </div>
        <h1>{inviteTranslations.reward}</h1>
        <p>{inviteTranslations.inviteeReward}</p>
        <div>
          <button
            className="rounded-full bg-gray-2 px-2"
            onClick={() => setIsOpen(true)}
          >
            <div className="flex items-center p-2 text-gray-5 ">
              <p className="mr-2">{inviteTranslations.how}</p>{" "}
              <FaChevronUp color="white" />
            </div>
          </button>
        </div>

        <div className="gradient-background rounded-2xl w-full">
          <div className="bg-black border-gray-3 border rounded-2xl p-4 w-full">
            <div className="flex flex-col gap-4 text-left">
              <h3>{inviteTranslations.invite}</h3>
              <div className="flex justify-between items-center text-gray-5">
                <p>{link}</p>
                <CopyButton onClick={handleCopy} disabled={copied} />
              </div>
            </div>
          </div>
        </div>

        <div className="text-left">
          <div className="bg-black border-gray-3 border rounded-2xl p-4 w-full flex flex-col gap-y-2">
            {inviteTranslations.inviteCode}
            <input
              className="bg-black placeholder-gray-5 focus:outline-none border-b border-gray-5 pt-2"
              type="input"
              placeholder={inviteTranslations.inviteCodePlaceholder}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
            />
            <div className="flex justify-end">
              <TextButton onClick={() => console.log("clicked")}>
                {inviteTranslations.getReward}
              </TextButton>
            </div>
          </div>
        </div>

        <div className="bg-black border-gray-3 border rounded-2xl p-4 w-full">
          <div className="flex flex-col gap-4 text-left ">
            <h3>{inviteTranslations.totalRewards}</h3>
            <div className="flex justify-left gap-1 items-baseline">
              <h2>{trimEnd(totalEarned, "G$ ")}</h2>
              <h4 className="text-gray-5">G$</h4>
            </div>
          </div>
        </div>

        <div className="bg-black border-gray-3 border rounded-2xl p-4 w-full">
          <div className="flex flex-col gap-4 text-left ">
            <h3>{inviteTranslations.whoJoined}</h3>
            <div className="flex flex-col gap-y-1">
              {invitees.map(({ address, status }) => (
                <div
                  className="flex justify-between items-center"
                  key={address}
                >
                  <div className="flex gap-3">
                    <div className="rounded-full bg-gray-3 w-6 flex-center">
                      <Image
                        src={Person}
                        alt={"friend"}
                        width={12}
                        height={12}
                      />
                    </div>
                    <p>{address}</p>
                  </div>

                  <div className="flex gap-3 justify-center items-center">
                    <p>{upperFirst(status)}</p>
                    {status === inviteTranslations.joined ? (
                      <MdCheck color={"green"} />
                    ) : (
                      <GoClock />
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex gap-1">
              <div className="w-[24px]">
                <MdInfo size={24} />
              </div>

              <h6>{inviteTranslations.friendReminder}</h6>
            </div>
          </div>
        </div>
      </div>
      <BottomSlider isOpen={isOpen} setIsOpen={setIsOpen}>
        <div className="flex flex-col gap-6">
          <div className="text-2xl">{inviteTranslations.how}</div>
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div>
                <GradientCircle text={"1"} />
              </div>
              <div>{inviteTranslations.shareLink}</div>
            </div>
            <div className="flex items-center gap-2">
              <div>
                <GradientCircle text={"2"} />
              </div>
              <div>{inviteTranslations.ensureSignup}</div>
            </div>
            <div className="flex items-center gap-2">
              <GradientCircle text={"3"} />
              <div>{inviteTranslations.rewardReceival}</div>
            </div>
            <div className="flex">
              <p className="text-gray-5 mr-2">
                {inviteTranslations.sponsoredBy}
              </p>
              <Image src={Celo} alt="celo" width={50} />
            </div>
          </div>
        </div>
      </BottomSlider>
    </Fallback>
  )
}
