import Home from "./storefront";
import {getSite} from "./server-site";
export const dynamic="force-dynamic";
export default async function Page(){
 const {site}=await getSite();
 return <Home initialSite={site}/>;
}
