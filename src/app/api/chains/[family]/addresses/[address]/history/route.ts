// /api/chains/{family}/addresses/{address}/transactions
import { NextRequest, NextResponse } from "next/server"

import { throwIfQueryParamIsNull } from "@/app/api/utils/throwIfQueryParamIsNull"
import {
  BASE_CHAIN_ID,
  ETHEREUM_CHAIN_ID,
  OPTIMISM_CHAIN_ID,
  POLYGON_CHAIN_ID,
} from "@/chain/chain-ids"
import { SUPPORTED_FAMILIES } from "@/chain/provider/Solana/types"
import { getAllAlchemyTransactions } from "@/hooks/useLedger/alchemyEVMHandler"
import { getAllScanTransactions } from "@/hooks/useLedger/scanEVMHandler"
import { Tx } from "@/hooks/useLedger/types"

export async function GET(
  request: NextRequest,
  {
    params,
  }: {
    params: Promise<{ family: SUPPORTED_FAMILIES; address: string }>
  },
) {
  try {
    const searchParams = request.nextUrl.searchParams
    const chainId = searchParams.get("chainId")
    const { family, address } = await params
    throwIfQueryParamIsNull({ address, family, chainId })
    const parsedChainId = parseInt(chainId as string)

    const transactions: Tx[] = await getTransactions(parsedChainId, address)
    const sortedTransactions = transactions.sort(
      (a, b) => b.timestamp - a.timestamp,
    )
    return NextResponse.json(sortedTransactions)
  } catch (e: unknown) {
    console.error(e)
    return NextResponse.json(
      { message: "Failed to process request", error: e },
      { status: 500 },
    )
  }
}

const getTransactions = async (chainId: number, address: string) => {
  switch (chainId) {
    case ETHEREUM_CHAIN_ID:
    case POLYGON_CHAIN_ID:
    case BASE_CHAIN_ID:
    case OPTIMISM_CHAIN_ID:
      // TODO: BNB is not working properly atm
      return await getAllAlchemyTransactions(chainId, address)
    default:
      return await getAllScanTransactions(chainId, address)
  }
}
