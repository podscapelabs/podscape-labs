/** Compact visual names only; full labels remain in pickers and accessible names. */
const aliases:Record<string,string>={
 "Recent products":"Recent","Shop dashboard":"Dashboard","Owner Tools":"Studio","Species Desk":"Species","Product Desk":"Products","Guide Desk":"Guides",
 "Quick Care":"Care","Add observation":"Notes","Bulk QR labels":"Bulk QR","Archived bins":"Archived","My Collection":"Collection","QR Creator":"QR","Care Schedule":"Schedule","Crossword Colony":"Crossword",
 "Colony Connections":"Connect","Word Burrow":"Burrow","Species Detective":"Detective","Word Search":"Word Find",
 "Keeper's Challenge":"Challenge","Word of the Week":"Word Week","Species Quiz":"Quiz",
 "Card Catalogue":"Cards","My Progress":"Progress","Updates & Improvements":"Updates","Explore PodScape":"Explore",
 "Vendor Directory":"Vendors","Creative Network":"Creators","Scan bin":"Scan","Create QR":"QR",
 "Log care":"Care","Multi-care":"Multi-care","Add note":"Notes","All colonies":"Colonies","Care history":"History",
 "Recent activity":"Activity","Saved species":"Saved","Care Guides":"Guides","Import bins":"Import",
 "Species photos":"Photos","My Colonies":"Colonies","Request Species":"Request","Add Photo":"Photos","Search species":"Search",
 "Saved Species":"Saved","Community makers":"Makers","Browse products":"Products","Search Shop":"Search",
 "Vendor Application":"Apply","Game categories":"Categories","My games":"My games","Pod Exchange":"Exchange",
 "The Pod Exchange":"Exchange","Picture puzzles":"Puzzles","Picture Puzzles":"Puzzles","My progress":"Progress",
 "Market rankings":"Markets","Puzzle library":"Library","Platform Analytics":"Analytics","Feedback Desk":"Feedback",
 "Puzzle Desk":"Puzzles","Early Access":"Access","Photo Contributions":"Photos","Species Requests":"Requests",
 "Spotlight Desk":"Spotlight","Updates Desk":"Updates","Vendor Desk":"Vendors","PodBound Card Desk":"PodBound",
 "The Game":"Game","Card Gallery":"Cards","PodBound Shop":"Merch","Real Species":"Species","Explore Shop":"Shop","All Guides":"Guides","Getting Started":"Start","Colony Management":"Colonies","Owner Security":"Security","Leaf Ledger":"Index", "Species Collection":"Collection", "Arcade Rankings":"Rankings","Market Rankings":"Markets" ,"Care History":"History","Community":"Community","Collection":"Collection","Categories":"Categories"
};
export function shortcutDisplayLabel(full:string):string{
 if(aliases[full])return aliases[full];
 if(full.length<=10)return full;
 // Dynamic games and future entries must also respect the compact tile contract.
 const words=full.trim().split(/\s+/);
 const meaningful=words.filter(word=>!["the","a","of","my","your"].includes(word.toLowerCase()));
 const first=meaningful[0]||words[0]||full;
 return first.length<=10?first:first.slice(0,9)+"…";
}
