import {notFound} from "next/navigation";
import {getSite,metadataFor} from "../../server-site";
import {PageContent} from "../../site-content";
import type {Metadata} from "next";
export const dynamic="force-dynamic";
type Props={params:Promise<{slug:string}>};
export async function generateMetadata({params}:Props):Promise<Metadata>{
 const {slug}=await params,{site,available}=await getSite(),page=site.pages.find(p=>p.slug===slug&&p.enabled);
 return page?metadataFor(site,available,page):{title:"Page unavailable",robots:{index:false,follow:false}};
}
export default async function Content({params}:Props){
 const {slug}=await params,{site}=await getSite(),page=site.pages.find(p=>p.slug===slug&&p.enabled);
 if(!page)notFound();return <PageContent site={site} page={page}/>;
}
