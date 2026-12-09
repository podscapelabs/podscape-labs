"use client";
import {Children,isValidElement,useState,type ReactNode} from "react";
export default function VendorFilter({children}:{children:ReactNode}){
 const [query,setQuery]=useState("");
 const rows=Children.toArray(children);
 const filtered=rows.filter(row=>isValidElement<{ "data-vendor-search"?:string }>(row)&&(row.props["data-vendor-search"]||"").toLowerCase().includes(query.trim().toLowerCase()));
 return <><label>Search vendors<input type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Name, country or status"/></label><p>{filtered.length} of {rows.length} sources</p>{filtered.length?filtered:<p>No matching vendors.</p>}</>;
}
