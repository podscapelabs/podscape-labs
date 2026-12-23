import {VendorThreadView} from "./VendorThreadView";
export default async function StartThread({searchParams}:{searchParams:Promise<{vendor?:string}>}){
 const {vendor}=await searchParams;
 return <VendorThreadView vendor={vendor||""}/>;
}
