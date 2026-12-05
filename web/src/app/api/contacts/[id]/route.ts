import { NextResponse } from "next/server";
import { checkAdminPin, pinFromRequest } from "@/lib/admin-auth";
import { removeContact, updateContact } from "@/lib/store";
import type { ProjectRole } from "@/lib/types";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  if (!checkAdminPin(pinFromRequest(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  const body = (await req.json()) as {
    name?: string;
    telegram?: string;
    role?: ProjectRole;
    telegramAllowed?: boolean;
    note?: string;
  };
  const contact = updateContact(id, body);
  if (!contact) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  return NextResponse.json({ contact });
}

export async function DELETE(req: Request, ctx: Ctx) {
  if (!checkAdminPin(pinFromRequest(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const { id } = await ctx.params;
  try {
    const ok = removeContact(id);
    if (!ok) {
      return NextResponse.json({ error: "not_found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "fail";
    return NextResponse.json(
      { error: msg },
      { status: msg === "keep_owner" ? 403 : 400 },
    );
  }
}
