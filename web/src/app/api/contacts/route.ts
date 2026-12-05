import { NextResponse } from "next/server";
import { checkAdminPin, pinFromRequest } from "@/lib/admin-auth";
import { defaultTelegramAllowed } from "@/lib/roles";
import {
  addContact,
  isTelegramAllowed,
  listContacts,
} from "@/lib/store";
import type { ProjectRole } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const check = searchParams.get("check");
  if (check) {
    const result = isTelegramAllowed(check);
    return NextResponse.json(result);
  }

  if (!checkAdminPin(pinFromRequest(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  return NextResponse.json({ contacts: listContacts() });
}

export async function POST(req: Request) {
  if (!checkAdminPin(pinFromRequest(req))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  try {
    const body = (await req.json()) as {
      name?: string;
      telegram?: string;
      role?: ProjectRole;
      telegramAllowed?: boolean;
      note?: string;
    };
    if (!body.telegram?.trim() || !body.role) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }
    const contact = addContact({
      name: body.name || body.telegram,
      telegram: body.telegram,
      role: body.role,
      telegramAllowed:
        body.telegramAllowed ?? defaultTelegramAllowed(body.role),
      note: body.note,
    });
    return NextResponse.json({ contact }, { status: 201 });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "fail";
    const status = msg === "telegram_exists" ? 409 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
