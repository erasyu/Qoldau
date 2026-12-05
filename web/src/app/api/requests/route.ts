import { NextResponse } from "next/server";
import { listRequests, openRequestsSorted } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const open = searchParams.get("open") === "1";
  return NextResponse.json({
    requests: open ? openRequestsSorted() : listRequests(),
  });
}
