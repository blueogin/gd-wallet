"use client"

import { ReactNode } from "react"

type RowProps = {
  node1?: ReactNode
  node2?: ReactNode
  node3?: ReactNode
  node4?: ReactNode
}

export const Row = ({ node1, node2, node3, node4 }: RowProps) => (
  <div>
    <div className="flex justify-between items-start self-stretch mb-1 gap-1">
      <div className="text-sm">{node1}</div>
      <div>{node3}</div>
    </div>
    <div className="flex justify-between items-start self-stretch gap-1">
      <div className="text-gray-5 text-xs">{node2}</div>
      <div className="text-gray-5 text-xs">{node4}</div>
    </div>
  </div>
)
