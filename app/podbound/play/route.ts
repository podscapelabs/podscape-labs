import { readFile } from "node:fs/promises";
import { isAdminAuthenticated } from "@/lib/admin-auth";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export async function GET() {
  const headers = {"Cache-Control":"private, no-store, max-age=0","X-Robots-Tag":"noindex, nofollow, noarchive","X-Frame-Options":"DENY","X-Content-Type-Options":"nosniff","Referrer-Policy":"same-origin"};
  if (!(await isAdminAuthenticated())) return new Response("Owner testing only. Sign in to the owner desk first.",{status:403,headers});
  const source = await readFile(process.cwd() + "/app/podbound/play/simulator.html","utf8");
  const identity = JSON.stringify({displayName:"Owner playtest",shortId:"OWNER-TEST"});
  const html = source.replace("__PODBOUND_PLAYER_IDENTITY__",identity).replace('fetch("/api/playtest-reports"', 'fetch("/api/podbound/owner-test-report"');
  return new Response(html,{headers:{...headers,"Content-Type":"text/html; charset=utf-8"}});
}
