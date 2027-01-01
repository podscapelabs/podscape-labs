import type {Metadata} from "next";
import LifetimeExpRankings from "./LifetimeExpRankings";
export const metadata:Metadata={title:"Lifetime EXP Rankings | PodScape Labs",robots:{index:false,follow:false}};
export default function Page(){return <LifetimeExpRankings/>;}
