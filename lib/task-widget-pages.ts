export function taskWidgetPage<T>(tasks:readonly T[],size:"small"|"medium"|"large",page:number){
 const pageSize=size==="small"?1:size==="medium"?3:Math.max(1,tasks.length);
 const pages=Math.max(1,Math.ceil(tasks.length/pageSize));
 const index=Math.min(Math.max(0,Math.floor(Number.isFinite(page)?page:0)),pages-1);
 return {pageSize,pages,index,shown:tasks.slice(index*pageSize,(index+1)*pageSize)};
}
