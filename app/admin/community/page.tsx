import {redirect} from "next/navigation";
import {isAdminAuthenticated} from "@/lib/admin-auth";
import {OwnerDeskHeader,OwnerDeskNotice} from "@/components/OwnerDeskFoundation";
import {getCommunityGroups,type CommunityGroup} from "@/lib/community-groups";
import {saveGroup,removeGroup} from "./actions";
import styles from "./community.module.css";
export const dynamic="force-dynamic";
export const metadata={title:"Community Desk | PodScape",robots:{index:false,follow:false}};
function Fields({group:g}:{group?:CommunityGroup}){
 return <><input type="hidden" name="id" value={g?.id||""}/><label>Group name<input name="name" required maxLength={100} defaultValue={g?.name}/></label><label>Facebook group URL<input name="href" type="url" required maxLength={1000} placeholder="https://www.facebook.com/groups/…" defaultValue={g?.href}/></label><label>Photo or logo URL<input name="image_url" type="url" maxLength={1000} defaultValue={g?.image_url}/></label><label>Category<input name="category" maxLength={60} placeholder="Isopods, Springtails…" defaultValue={g?.category}/></label><label>Description<textarea name="description" maxLength={300} rows={2} defaultValue={g?.description}/></label><label>Display order<input name="position" type="number" min={0} max={9999} defaultValue={g?.position??0} required/></label><label className={styles.check}><input name="published" type="checkbox" defaultChecked={g?.published??false}/> Published</label><button type="submit">Save group</button></>;
}
export default async function CommunityDesk({searchParams}:{searchParams:Promise<{saved?:string;error?:string}>}){
 if(!await isAdminAuthenticated())redirect("/admin");
 const [groups,q]=await Promise.all([getCommunityGroups(true),searchParams]);
 return <main className={styles.page}><OwnerDeskHeader area="Community" title="Community Desk" description="Curate independent hobby communities." icon="community" actions={[{href:"/community",label:"View Community",icon:"community",external:true}]}/>
 {q.saved&&<OwnerDeskNotice kind="success">Community group saved.</OwnerDeskNotice>}{q.error&&<OwnerDeskNotice kind="error">Could not save. Check the group URL and fields.</OwnerDeskNotice>}
 {groups===null?<OwnerDeskNotice kind="error">Community storage is unavailable.</OwnerDeskNotice>:<><details className={styles.card} open={!groups.length}><summary>Add Facebook group</summary><form action={saveGroup}><Fields/></form></details><h2>Facebook groups · {groups.length}</h2>{groups.map(g=><details className={styles.card} key={g.id}><summary>{g.name} · {g.published?"Published":"Hidden"}</summary><form action={saveGroup}><Fields group={g}/></form><details><summary>Remove group</summary><form action={removeGroup}><input type="hidden" name="id" value={g.id}/><button type="submit">Confirm removal</button></form></details></details>)}</>}
 </main>;
}