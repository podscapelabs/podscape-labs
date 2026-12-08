import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {createClient} from "@supabase/supabase-js";
import {createServerClient} from "@supabase/ssr";

const url=process.env.SUPABASE_URL;
assert.equal(url,"http://127.0.0.1:54321");
const key=process.env.SUPABASE_PUBLISHABLE_KEY;
const admin=createClient(url,process.env.SUPABASE_SERVICE_ROLE_KEY);
function ok(result){assert.ifError(result.error);return result.data}
async function account(){
  const email=randomUUID()+"@example.invalid",password=randomUUID();
  const {user}=ok(await admin.auth.admin.createUser({email,password,email_confirm:true,user_metadata:{display_name:"test_"+randomUUID().replaceAll("-","").slice(0,16)}}));
  ok(await admin.from("early_access_testers").insert({email}));
  return {email,password,id:user.id};
}
async function login({email,password}){
  const jar=new Map();
  const db=createServerClient(url,key,{cookies:{getAll:()=>Array.from(jar,([name,value])=>({name,value})),setAll:rows=>rows.forEach(({name,value})=>jar.set(name,value))}});
  ok(await db.auth.signInWithPassword({email,password}));
  return {db,cookie:[...jar].map(([n,v])=>n+"="+v).join("; ")};
}
const a=await account(),b=await account();
const first=await login(a),second=await login(a),other=await login(b);
const species="test-"+randomUUID();
ok(await admin.from("species_records").insert({id:species,slug:species,record:{kind:"species"}}));
for(const [actor,session] of [[a,first],[b,other]]){
  ok(await session.db.from("member_species_collection").insert({user_id:actor.id,species_id:species}));
  ok(await admin.from("member_species_views").upsert({user_id:actor.id,species_id:species}));
  ok(await admin.from("member_progress_events").insert({user_id:actor.id,event_key:"qa-fixture",source:"qa"}));
  ok(await session.db.from("keeper_enclosures").insert({user_id:actor.id,species_id:species,name:"QA enclosure"}));
}
async function sync(session,body,status){
  const res=await fetch("http://127.0.0.1:3000/api/preferences/sync",{method:body?"POST":"GET",headers:{cookie:session.cookie,"content-type":"application/json"},body:body&&JSON.stringify(body)});
  assert.equal(res.status,status,"Unexpected preference sync response");
  return res.json();
}
const preferences={home:{order:["recent","spotlight"],visible:["recent"]},navHome:["shop"],navBottom:["home"]};
await sync(first,{revision:0,preferences},200);
const saved=await sync(second,null,200);
assert.deepEqual(saved.preferences.home.visible,["recent"]);
assert.equal((await sync(other,null,200)).revision,0);
const changed={...preferences,home:{order:["spotlight","recent"],visible:["spotlight"]}};
await sync(second,{revision:saved.revision,preferences:changed},200);
await sync(first,{revision:saved.revision,preferences},409);
assert.deepEqual((await sync(first,null,200)).preferences.home.visible,["spotlight"]);
await sync(other,{revision:0,preferences},200);
for(const [member,session,foreign] of [[a,first,b],[b,other,a]]){
  for(const table of ["keeper_enclosures","member_species_collection","member_ui_preferences","member_progress_events","member_species_views"]){
    const rows=ok(await session.db.from(table).select("user_id").eq("user_id",foreign.id));
    assert.equal(rows.length,0,table);
    assert.ok(ok(await session.db.from(table).select("user_id").eq("user_id",member.id)).length,table);
  }
}
console.log("Two confirmed member accounts isolated. Cross-session save, reload and stale revision checks passed.");
