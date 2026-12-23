import {VendorThreadView} from "../../VendorThreadView";
export default async function Conversation({params}:{params:Promise<{vendor:string;keeper:string}>}){
 return <VendorThreadView {...await params}/>;
}
