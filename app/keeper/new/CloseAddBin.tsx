"use client";
import {useRouter} from "next/navigation";
import {PodscapeLineIcon} from "@/components/PodscapeLineIcon";
import {canReturnFromAddBin} from "@/components/AppSwipeBack";
import {canLeaveInlineWorkflow} from "@/components/inline-workflow-guard";

export function CloseAddBin(){
 const router=useRouter();
 function close(){
  if(!canLeaveInlineWorkflow())return;
  if(canReturnFromAddBin())router.back();
  else router.replace("/keeper/collection");
 }
 return <button data-ps-action="icon" type="button" aria-label="Close Add Bin" onClick={close}><PodscapeLineIcon name="close"/></button>;
}
