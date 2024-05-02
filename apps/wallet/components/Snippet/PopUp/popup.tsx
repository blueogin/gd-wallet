import React from "react"
import Popup from "reactjs-popup"

interface PopupProps {
  isOpen: boolean
  setIsOpen: (isOpen: boolean) => void
  handleConfirm: () => void
  children: React.ReactNode
}

export const PopupConfirm: React.FC<PopupProps> = ({
  isOpen,
  setIsOpen,
  handleConfirm,
  children,
}) => (
  <Popup
    open={isOpen}
    closeOnDocumentClick
    onClose={() => setIsOpen(false)}
    contentStyle={{
      position: "fixed",
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    }}
  >
    <div className="bg-[#e9e9e9] border-gray-7 border rounded-2xl text-black w-[300px]">
      <div className="p-4 text-center">{children}</div>

      <div className="border-t border-gray-7 flex">
        <button
          className="flex-1 border-r border-gray-7 p-4 text-red-500"
          onClick={() => setIsOpen(false)}
        >
          Cancel
        </button>
        <button
          className="flex-1 p-4 font-bold text-blue-1"
          onClick={handleConfirm}
        >
          Copy
        </button>
      </div>
    </div>
  </Popup>
)
