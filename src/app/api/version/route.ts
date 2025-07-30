import { NextResponse } from "next/server"

import { newVercelConfig } from "@/configServerless"

export function GET() {
  try {
    return NextResponse.json(
      {
        version: newVercelConfig.currentCommitGitSha,
      },
      {
        status: 200,
      },
    )
  } catch (error) {
    return NextResponse.json({
      message: "Failed to process request",
      error: error,
    })
  }
}
