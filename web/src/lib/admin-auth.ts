import { timingSafeEqual } from "crypto";

/** Simple local admin PIN for hackathon demo panel. */
export function getAdminPin(): string {
  return process.env.ADMIN_PIN || "qoldau";
}

export function checkAdminPin(pin: string | null | undefined): boolean {
  const expected = getAdminPin();
  const got = (pin || "").trim();
  if (!got || got.length !== expected.length) return false;
  try {
    return timingSafeEqual(Buffer.from(got), Buffer.from(expected));
  } catch {
    return got === expected;
  }
}

export function pinFromRequest(req: Request): string | null {
  return (
    req.headers.get("x-admin-pin") ||
    new URL(req.url).searchParams.get("pin") ||
    null
  );
}
