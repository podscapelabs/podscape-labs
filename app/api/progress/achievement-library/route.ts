import {NextRequest,NextResponse} from "next/server";
import {customerSupabase} from "@/lib/customer-auth/server";
import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {getSpeciesRecords} from "@/lib/species-store";
import {collectionAchievementCatalog} from "@/lib/collection-achievements";
import {legacyLibraryRows} from "@/lib/achievement-engine/legacy-library";
import {mergeLibraryPages,type LibraryFilter} from "@/lib/achievement-engine/library-query";
import {libraryCategories,libraryPageSize,type LibraryCategory} from "@/lib/achievement-engine/library";
export const dynamic="force-dynamic";
export async function GET(request:NextRequest){
 const db=await customerSupabase();
 if(!db)return NextResponse.json({error:"Authentication required"},{status:401});
 const {data:{user}}=await db.auth.getUser();
 if(!user)return NextResponse.json({error:"Authentication required"},{status:401});
 const p=request.nextUrl.searchParams,category=p.get("category"),status=p.get("status"),rarity=p.get("rarity");
 if(category&&!libraryCategories.includes(category as LibraryCategory))return NextResponse.json({error:"Invalid category"},{status:400});
 if(status&&!["all","earned","locked"].includes(status))return NextResponse.json({error:"Invalid status"},{status:400});
 if(rarity&&!["common","uncommon","rare","epic","legendary","mythic"].includes(rarity))return NextResponse.json({error:"Invalid rarity"},{status:400});
 const filter:LibraryFilter={query:(p.get("q")??"").slice(0,160),category:category as LibraryCategory||undefined,status:(status??"all") as LibraryFilter["status"],rarity:rarity||undefined,after:(p.get("after")??"").slice(0,512),limit:libraryPageSize(Number(p.get("limit")??24))};
 const [unlocks,rules,records]=await Promise.all([db.from("member_achievements").select("achievement_key,unlocked_at").eq("user_id",user.id),db.from("achievement_reward_rules").select("achievement_key,exp"),getSpeciesRecords()]);
 if(unlocks.error)return NextResponse.json({error:"Achievement history unavailable"},{status:503});
 const earned=new Map<string,string>((unlocks.data??[]).map(r=>[r.achievement_key,r.unlocked_at]));
 const rewards=new Map<string,number>((rules.data??[]).map(r=>[r.achievement_key,Number(r.exp)]));
 const catalog=collectionAchievementCatalog(records,new Set(earned.keys()));
 const admin=getSupabaseAdmin();
 const rarities=new Map<string,{rarity:string;percentage:number}>();
 if(admin){const keys=[...new Set(catalog.map(a=>a.key).concat([...earned.keys()]))];for(let i=0;i<keys.length;i+=100){const result=await admin.from("universal_achievement_rarity").select("achievement_key,rarity,percentage").in("achievement_key",keys.slice(i,i+100));for(const r of result.data??[])rarities.set(r.achievement_key,{rarity:r.rarity,percentage:Number(r.percentage)});}}
 const rows=legacyLibraryRows(catalog,earned,rewards,rarities,filter);
 return NextResponse.json({...mergeLibraryPages(rows,[],filter),dynamicIncluded:false},{headers:{"Cache-Control":"private, no-store"}});
}
