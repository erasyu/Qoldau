import { NextResponse } from "next/server";
import { addVolunteer, listVolunteers } from "@/lib/store";
import type { DistrictId, HelpCategory, Locale } from "@/lib/types";
import { uid } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ volunteers: listVolunteers() });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      district?: DistrictId;
      skills?: HelpCategory[];
      availability?: string[];
      bio?: string;
      telegram?: string;
      locale?: Locale;
    };

    if (!body.name?.trim() || !body.skills?.length) {
      return NextResponse.json({ error: "invalid" }, { status: 400 });
    }

    const bioText = body.bio?.trim() || body.name;
    const volunteer = addVolunteer({
      id: uid("v"),
      name: body.name.trim(),
      district: body.district ?? "almaly",
      skills: body.skills,
      languages: [body.locale ?? "ru"],
      availability: body.availability?.length
        ? body.availability
        : ["weekday_evening"],
      bio: {
        ru: bioText,
        kk: bioText,
        en: bioText,
        tr: bioText,
      },
      rating: 5,
      completedCount: 0,
      verified: false,
      telegram: body.telegram?.trim() || undefined,
    });

    return NextResponse.json({ volunteer }, { status: 201 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "create_failed" }, { status: 500 });
  }
}
