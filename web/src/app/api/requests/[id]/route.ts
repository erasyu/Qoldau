import { NextResponse } from "next/server";
import { getRequest, updateRequest } from "@/lib/store";
import type { RequestStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const request = getRequest(id);
  if (!request) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ request });
}

export async function PATCH(req: Request, ctx: Ctx) {
  const { id } = await ctx.params;
  const body = (await req.json()) as {
    status?: RequestStatus;
    assignedVolunteerId?: string;
  };
  const updated = updateRequest(id, body);
  if (!updated) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ request: updated });
}
