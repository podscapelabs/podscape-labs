import { isAdminAuthenticated } from "@/lib/admin-auth";
export const dynamic = "force-dynamic";
export async function POST() {
  if (!(await isAdminAuthenticated())) return Response.json({error:"Owner access required."},{status:403});
  return Response.json({error:"Online report storage is not enabled in this owner test. Use Download Playtest Report to keep your results."},{status:503,headers:{"Cache-Control":"no-store"}});
}
