export function guestIndexEnabled(){
 return process.env.VERCEL_ENV==="preview" && process.env.VERCEL_GIT_COMMIT_REF==="refinement/new-year-2027" && process.env.PODSCAPE_GUEST_INDEX!=="off";
}

const privateSections=new Set(["my-collection","collection","identify","requests"]);
export function guestIndexRoute(path:string,method:string){
 if(method!=="GET"&&method!=="HEAD")return false;
 if(path==="/ledger")return true;
 const match=/^\/ledger\/([a-z0-9-]+)$/.exec(path);
 return !!match&&!privateSections.has(match[1]);
}
