export type ManagerView="overview"|"species"|"colonies"|"care"|"history";
export function resolveManagerView(view?:string,workflow?:string):ManagerView{
 if(view==="species"||view==="colonies"||view==="care"||view==="history"||view==="overview")return view;
 return workflow && workflow!=="colonies" ? "overview" : "colonies";
}
export function managerCollectionHref(options:{view?:string;species?:string;q?:string;intent?:string}={}){
 const params=new URLSearchParams({view:"colonies"});
 if(options.view==="active"||options.view==="saved"||options.view==="archived")params.set("collection",options.view);
 if(typeof options.species==="string"&&options.species)params.set("focus",options.species);
 if(typeof options.q==="string"&&options.q.trim())params.set("q",options.q.trim().slice(0,200));
 if(options.intent==="notes")params.set("intent","notes");
 return "/keeper?"+params.toString();
}
