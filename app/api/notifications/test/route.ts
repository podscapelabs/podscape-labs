import {customerSupabase,customerAuthSiteUrl} from "@/lib/customer-auth/server";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {sendInboxPush} from "@/lib/push-delivery";
export async function POST(req:Request){
 if(!customerAuthSiteUrl()||req.headers.get("origin")!==customerAuthSiteUrl()||!await isAdminAuthenticated())return Response.json({error:"Owner access required"},{status:403});
 const db=await customerSupabase();const user=db?(await db.auth.getUser()).data.user:null;
 if(!user)return Response.json({error:"Sign in required"},{status:401});
 try{return Response.json(await sendInboxPush(user.id))}catch{return Response.json({error:"Push delivery unavailable"},{status:503})}
}
