import {getSupabaseAdmin} from "@/lib/supabase-admin";
import {markets} from "@/lib/market-insights";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 const q=new URL(req.url).searchParams, species=q.get("species")||"",country=q.get("country")||"";
 if(!species||species.length>200||!Object.prototype.hasOwnProperty.call(markets,country))return Response.json({error:"Invalid query"},{status:400});
 const db=getSupabaseAdmin();if(!db)return Response.json({error:"Unavailable"},{status:503});
 const [packs,units]=await Promise.all([db.from("market_price_summary").select("country,currency,quantity,average,median,minimum,maximum,listings,vendors,last_observed,confidence").eq("species_id",species).eq("country",country).order("quantity").limit(50),
 db.from("market_unit_summary").select("unit_price,currency,vendors,listings").eq("species_id",species).eq("country",country).maybeSingle()]);
 const {data,error}=packs;
 if(error||units.error)return Response.json({error:"Unavailable"},{status:503});
 return Response.json({unit:units.data,prices:(data||[]).map(row=>({...row,confidence:row.vendors<3?"preliminary":row.confidence})),method:"Equal-weight seller averages of verified current retail asking prices",minimumVendors:1},{headers:{"Cache-Control":"public, max-age=300"}});
}
