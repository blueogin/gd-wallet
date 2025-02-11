import { MdCheck } from "react-icons/md"

import { ChainIcon } from "@/components/Typo/ChainIcon"
import { Chain } from "@/utils/chain"

export const ChainSelectorSliderRow = ({
  chain,
  onClick,
  selected,
}: {
  chain: Chain
  onClick: () => void
  selected: boolean
}) => {
  return (
    <div
      className="flex items-center justify-between gap-x-6 py-3 h-[50px] cursor-pointer"
      onClick={onClick}
    >
      <div className="flex gap-x-3 items-center">
        {ChainIcon(chain)}
        <p>{chain.chainName}</p>
      </div>
      <div className="flex flex-wrap gap-x-2 items-center">
        {selected && <MdCheck size={32} />}
      </div>
    </div>
  )
}
