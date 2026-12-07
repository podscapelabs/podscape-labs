import {PortalState} from "./PortalState";
export default function PortalRouteLoading(){return <main aria-busy="true" style={{minHeight:"65dvh",padding:"24px 16px"}}><PortalState kind="loading" title="Opening portal…"/></main>}
