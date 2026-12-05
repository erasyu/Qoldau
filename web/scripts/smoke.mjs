const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

async function j(path, opts) {
  const res = await fetch(`${base}${path}`, opts);
  const text = await res.text();
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    body = text.slice(0, 120);
  }
  return { status: res.status, body };
}

const results = [];

function ok(name, pass, detail) {
  results.push({ name, pass, detail });
  console.log(`${pass ? "OK" : "FAIL"}  ${name}${detail ? " — " + detail : ""}`);
}

const match = await j("/api/match", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    text: "Нужен кто-то завтра утром в Алатау свозить бабушку к врачу, срочно",
    requesterName: "Smoke",
    locale: "ru",
  }),
});
ok(
  "match parse+rank",
  match.status === 200 &&
    match.body?.matches?.length >= 1 &&
    match.body?.request?.parsed,
  `engine=${match.body?.engine} n=${match.body?.matches?.length}`,
);

const id = match.body?.request?.id;
const patch1 = await j(`/api/requests/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    status: "accepted",
    assignedVolunteerId: match.body.matches[0].volunteer.id,
  }),
});
ok("accept", patch1.status === 200 && patch1.body?.request?.status === "accepted");

const patch2 = await j(`/api/requests/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ status: "in_progress" }),
});
ok("in_progress", patch2.status === 200 && patch2.body?.request?.status === "in_progress");

const patch3 = await j(`/api/requests/${id}`, {
  method: "PATCH",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ status: "done" }),
});
ok("done", patch3.status === 200 && patch3.body?.request?.status === "done");

const vols = await j("/api/volunteers");
ok("volunteers", vols.status === 200 && vols.body?.volunteers?.length >= 5);

const reqs = await j("/api/requests?open=1");
ok("board open", reqs.status === 200 && Array.isArray(reqs.body?.requests));

const allow = await j("/api/contacts?check=Erasyu");
ok("allowlist Erasyu", allow.status === 200 && allow.body?.ok === true, allow.body?.contact?.role);

const deny = await j("/api/contacts?check=random_hacker_xyz");
ok("deny stranger", deny.status === 200 && deny.body?.ok === false);

const adminBad = await j("/api/contacts", { headers: { "x-admin-pin": "wrong" } });
ok("admin pin reject", adminBad.status === 401);

const adminOk = await j("/api/contacts", { headers: { "x-admin-pin": "qoldau" } });
ok(
  "admin list",
  adminOk.status === 200 && adminOk.body?.contacts?.some((c) => c.telegram === "erasyu"),
);

for (const path of ["/ru", "/ru/request", "/ru/board", "/ru/people", "/ru/volunteer", "/ru/jury", "/ru/admin", "/ru/report", "/tr", "/kk", "/en"]) {
  const res = await fetch(`${base}${path}`);
  ok(`page ${path}`, res.status === 200, String(res.status));
}

const failed = results.filter((r) => !r.pass);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
