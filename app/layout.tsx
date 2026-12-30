import type {Metadata} from "next";
import {getSite,metadataFor} from "./server-site";
import "./globals.css";
export const dynamic="force-dynamic";
export async function generateMetadata():Promise<Metadata>{
 const {site,available}=await getSite();return metadataFor(site,available);
}
export default function Layout({children}:{children:React.ReactNode}){
 return <html lang="en"><body>{children}</body></html>;
}
