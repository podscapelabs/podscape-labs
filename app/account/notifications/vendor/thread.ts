export const uuid=/^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
export function threadHref(vendor:string,keeper:string){
 return "/account/notifications/vendor/"+vendor+"/"+keeper;
}
export function previewMessages(){
 return process.env.VERCEL_ENV==="preview";
}
