import type { Metadata } from "next";
import {PlatformShell} from "@/components/PlatformShell";
import {customerSupabase} from "@/lib/customer-auth/server";
import {CommunityPortal} from "./CommunityPortal";

import {getCommunityGroups} from "@/lib/community-groups";
export const metadata:Metadata={
  title:"Community | PodScape Labs",
  description:"Explore the people, projects and shared discoveries that make up the PodScape community.",
  robots:{index:false,follow:false}
};

export const dynamic="force-dynamic";
export default async function CommunityPage(){
 const [db,groups]=await Promise.all([customerSupabase(),getCommunityGroups()]);
 const {data:{user}}=db?await db.auth.getUser():{data:{user:null}};
 return <PlatformShell><CommunityPortal scope={user?.id||"guest"} facebookGroups={groups||[]}/></PlatformShell>;
}
