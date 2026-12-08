import {libraryPageSize,type LibraryEntry,type LibraryPage,type LibraryCategory} from "./library";
export type LibraryFilter={query?:string;category?:LibraryCategory;rarity?:string;status?:"all"|"earned"|"locked";after?:string;limit?:number};
export function matchesLibraryEntry(entry:LibraryEntry,filter:LibraryFilter){
 if(entry.hidden&&!entry.unlockedAt)return false;
 if(filter.category&&entry.category!==filter.category)return false;
 if(filter.rarity&&entry.rarity!==filter.rarity)return false;
 if(filter.status==="earned"&&!entry.unlockedAt)return false;
 if(filter.status==="locked"&&entry.unlockedAt)return false;
 const q=filter.query?.normalize("NFKC").trim().toLowerCase();
 return !q||[entry.title,entry.description,entry.category].some(v=>v.normalize("NFKC").toLowerCase().includes(q));
}
// Inputs must be independently filtered, ordered by key and bounded by limit+1.
// Use the same binary key ordering in database queries (COLLATE "C").
export function mergeLibraryPages(legacy:readonly LibraryEntry[],dynamic:readonly LibraryEntry[],filter:LibraryFilter):LibraryPage{
 const limit=libraryPageSize(filter.limit??24),entries=new Map<string,LibraryEntry>();
 for(const row of [...legacy,...dynamic])if((!filter.after||row.key>filter.after)&&matchesLibraryEntry(row,filter))entries.set(row.key,row);
 const sorted=[...entries.values()].sort((a,b)=>a.key<b.key?-1:a.key>b.key?1:0);
 const page=sorted.slice(0,limit);
 return {entries:page,nextCursor:sorted.length>limit?page[page.length-1].key:null};
}
