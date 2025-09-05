import { type NextRequest, NextResponse } from "next/server"
import { MoonPay } from "@moonpay/moonpay-node"

import { moonPayConfig } from "@/configServerless"

/**
 * This endpoint generates the signature needed by moonpay to include addresses in the Moonpay widget.
 * https://dev.moonpay.com/docs/on-ramp-react-sdk#url-signing
 */
export async function POST(request: NextRequest) {
  try {
    if (!moonPayConfig.apiKey) {
      throw new Error("Moonpay key not found")
    }

    const body = await request.json()
    const url = body.url

    const moonpay = new MoonPay(moonPayConfig.apiKey)
    const signature = moonpay.url.generateSignature(url)

    return NextResponse.json(signature, { status: 200 })
  } catch (error) {
    return NextResponse.json({ error }, { status: 500 })
  }
}
