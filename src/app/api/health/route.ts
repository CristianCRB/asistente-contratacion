import { NextResponse } from "next/server"
import { ensureBootstrapAdmin } from "@/lib/auth"

export const runtime = "nodejs"

export async function GET() {
  try {
    await ensureBootstrapAdmin()
    return NextResponse.json({ ok: true, ts: Date.now() })
  } catch (err) {
    const message = err instanceof Error ? err.message : "error"
    return NextResponse.json({ ok: false, error: message }, { status: 500 })
  }
}