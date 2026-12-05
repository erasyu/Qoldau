import { NextResponse } from "next/server";
import { matchVolunteers } from "@/lib/match";
import { parseRequest } from "@/lib/parse";
import { addRequest, listVolunteers } from "@/lib/store";
import type { Locale } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      text?: string;
      requesterName?: string;
      contact?: string;
      locale?: Locale;
    };

    const text = body.text?.trim();
    if (!text || text.length < 8) {
      return NextResponse.json({ error: "text_required" }, { status: 400 });
    }

    const locale = body.locale ?? "ru";
    const parsed = await parseRequest(text, locale);
    const request = addRequest({
      id: uid("r"),
      createdAt: new Date().toISOString(),
      status: "matched",
      requesterName: body.requesterName?.trim() || "Anonymous",
      contact: body.contact?.trim() || undefined,
      parsed,
    });

    const matches = matchVolunteers(request, listVolunteers(), 3);
    return NextResponse.json({ request, matches, engine: parsed.source });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "match_failed" }, { status: 500 });
  }
}
