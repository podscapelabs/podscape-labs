import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const read=p=>readFileSync(p,"utf8");
const compiled=ts.transpile(read("lib/keeper-profile.ts"),{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022});
const m=await import("data:text/javascript;base64,"+Buffer.from(compiled).toString("base64"));
assert.deepEqual(Object.values(m.privateKeeper()),[false,false,false,false,false]);
assert.equal(m.validKeeperPrivacy(m.privateKeeper()),true);
assert.equal(m.validKeeperPrivacy({...m.privateKeeper(),id:"another-user"}),false);
assert.equal(m.validKeeperPrivacy({...m.privateKeeper(),wishlist_public:"true"}),false);
assert.equal(m.parseKeeperPrivacy({wishlist_public:"true"}).wishlist_public,false);
assert.equal(m.validKeeperUsername("name@example.com"),false);
assert.equal(m.validKeeperUsername("me"),false);
assert.deepEqual(m.earnedMasteryIds(["milestone:species_population:pod:100","milestone:species_longevity:pod:365","milestone:species_breeding:pod:1"]),["pod"]);
assert.deepEqual(m.earnedMasteryIds(["milestone:species_population:pod:100","milestone:species_longevity:pod:90","milestone:species_breeding:pod:1"]),[]);
const sql=read("docs/keeper-profile-privacy-cutover.sql");
for(const col of m.sharingKeys.filter(k=>k!=="wishlist_public"))assert.match(sql,new RegExp(col+" boolean not null default false"));
assert.match(sql,/where p.keeper_profile_public/);
assert.match(sql,/p.id=p_user_id and p.wishlist_public and p.keeper_profile_public/);
for(const col of m.sharingKeys.slice(1))assert.match(sql,new RegExp("case when p\\."+col+" then"));
assert.match(sql,/from public,anon,authenticated/);
assert.match(sql,/to service_role/);
assert.doesNotMatch(sql,/c\.(notes|name|label|source|acquired_on)|u\.email[,)]/);
assert.match(read("app/community/keepers/actions.ts"),/eq\("id",user.id\)/);
assert.match(read("app/community/keepers/actions.ts"),/VERCEL_ENV==="preview"/);
for(const file of ["app/community/keepers/page.tsx","app/community/keepers/[username]/page.tsx"]){
 assert.match(read(file),/user\?\.email_confirmed_at/);
 assert.match(read(file),/force-dynamic/);
}
assert.match(read("app/community/keepers/[username]/page.tsx"),/if\(preview\|\|!validKeeperUsername/);
assert.match(read("app/community/keepers/page.tsx"),/preview\?demoKeepers/);
assert.match(read("app/account/wishlist/[id]/page.tsx"),/preview"&&!ownPreview\)notFound/);
console.log("Keeper privacy, mastery, demo and route source checks passed.");

// Cutover must be atomic, master-visibility checked by the database, and no
// legacy standalone wishlist migration can silently reopen a private profile.
assert.match(sql,/begin;[\s\S]*add column if not exists wishlist_public boolean not null default false[\s\S]*commit;/);
assert.match(sql,/check \(not keeper_profile_public or display_name/);
assert.match(sql,/read_completed_keeper_mastery\(p.id\)/);
assert.match(sql,/public.read_mastery_verified_progress\(p_user_id\)/);
assert.match(sql,/unnest\(array\[10,25,50,100\]\)/);
assert.match(sql,/c.created_at<=now\(\)/);
assert.match(sql,/revoke all on function public.read_completed_keeper_mastery\(uuid\) from public,anon,authenticated/);
assert.doesNotMatch(sql,/\b(delete from|truncate|drop table|insert into public.member_progress_events)\b/i);
const own=read("app/community/keepers/[username]/page.tsx");
assert.match(own,/masteryAlbum\(\{art:\[\],colonies/);
assert.match(own,/seal.earned===seal.total/);
assert.match(own,/read_mastery_verified_progress/);
assert.match(own,/forecastRetirement\(actualExp,rewards\)/);
assert.match(own,/readAll<Colony>/);
assert.match(read("app/community/keepers/actions.ts"),/requireCustomerPreviewAccess\(\{user\}\)/);
assert.match(read("app/community/keepers/actions.ts"),/validKeeperUsername\(profile.display_name\)/);
assert.match(read("components/KeeperPrivacySettings.tsx"),/!usernameValid/);
assert.match(read("lib/keeper-profile-server.ts"),/getApprovedSpeciesThumbnails/);
assert.match(read("app/community/keepers/KeeperProfileView.tsx"),/!preview&&shareable&&prefs\?\.keeper_profile_public/);
console.log("Atomic cutover, verified mastery projection, private pagination and profile sharing safeguards checked.");
