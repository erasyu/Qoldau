import { NextResponse } from "next/server";
import { matchVolunteers } from "@/lib/match";
import { getRequest, listVolunteers } from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const request = getRequest(id);
  if (!request) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const matches = matchVolunteers(request, listVolunteers(), 3);
  return NextResponse.json({ request, matches });
}
