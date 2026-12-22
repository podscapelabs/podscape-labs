export const memoPrefix = "memo:";
export function readMemo(value:string){
 if(!value.startsWith(memoPrefix))return null;
 try{
  const [title,description]=JSON.parse(value.slice(memoPrefix.length));
  if(typeof title==="string"&&title.trim()&&title.length<=80&&typeof description==="string"&&description.trim()&&description.length<=280)
   return {title,description,label:"MEMO",href:value,image:null,alt:""};
 }catch{}
 return null;
}
