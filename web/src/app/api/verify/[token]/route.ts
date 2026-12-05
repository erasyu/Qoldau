import { NextResponse } from "next/server";
import { getVolunteer } from "@/lib/store";
import {
  getRequestByVerifyToken,
  verifyRequestByToken,
} from "@/lib/store";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };

export async function GET(_req: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  const request = getRequestByVerifyToken(token);
  if (!request) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const volunteer = request.assignedVolunteerId
    ? getVolunteer(request.assignedVolunteerId)
    : null;
  return NextResponse.json({
    request: {
      id: request.id,
      status: request.status,
      requesterName: request.requesterName,
      summary: request.parsed.summary,
      category: request.parsed.category,
      district: request.parsed.district,
      verifiedAt: request.verifiedAt,
      verifiedByName: request.verifiedByName,
      assignedVolunteerId: request.assignedVolunteerId,
    },
    volunteer: volunteer
      ? { id: volunteer.id, name: volunteer.name }
      : null,
  });
}

export async function POST(req: Request, ctx: Ctx) {
  const { token } = await ctx.params;
  const body = (await req.json().catch(() => ({}))) as {
    volunteerName?: string;
  };
  const existing = getRequestByVerifyToken(token);
  if (!existing) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (existing.verifiedAt) {
    return NextResponse.json({ request: existing, already: true });
  }
  const name =
    body.volunteerName?.trim() ||
    (existing.assignedVolunteerId
      ? getVolunteer(existing.assignedVolunteerId)?.name
      : null) ||
    "Volunteer";
  const updated = verifyRequestByToken(token, name);
  if (!updated) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({
    request: {
      id: updated.id,
      status: updated.status,
      requesterName: updated.requesterName,
      summary: updated.parsed.summary,
      category: updated.parsed.category,
      district: updated.parsed.district,
      verifiedAt: updated.verifiedAt,
      verifiedByName: updated.verifiedByName,
      assignedVolunteerId: updated.assignedVolunteerId,
    },
    already: false,
  });
}
