import { NextResponse } from "next/server";
import { isTelegramAllowed } from "@/lib/store";

export const dynamic = "force-dynamic";

/** Allowlist check for local Telegram long-poll (no admin UI). */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const check = searchParams.get("check");
  if (check === null) {
    return NextResponse.json(
      { error: "use ?check=@username" },
      { status: 400 },
    );
  }
  const result = isTelegramAllowed(check);
  return NextResponse.json(result);
}
