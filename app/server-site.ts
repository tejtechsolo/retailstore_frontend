import "server-only";
import {cache} from "react";
import {fallbackSite,type Site,type ContentPage} from "./site-types";
import type {Metadata} from "next";

// Only a fixed deployment-provided origin is contacted. Never use the
// request host, CMS canonical URL or an admin-entered image as a fetch target.
export const getSite=cache(async ():Promise<{site:Site;available:boolean}>=>{
 try{
  const origin=new URL(process.env.API_ORIGIN||"http://127.0.0.1:4000");
  if(origin.username||origin.password||origin.pathname!=="/"||origin.search||origin.hash||!(origin.protocol==="https:"||(!process.env.VERCEL&&origin.protocol==="http:")))throw Error("Invalid origin");
  const headers:Record<string,string>={};if(process.env.API_PROXY_SECRET)headers["x-stock-proxy-secret"]=process.env.API_PROXY_SECRET;
  if(process.env.API_PROTECTION_BYPASS)headers["x-vercel-protection-bypass"]=process.env.API_PROTECTION_BYPASS;
  const response=await fetch(new URL("/api/site",origin),{headers,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(3500)});
  if(!response.ok)throw Error("Unavailable");const data=await response.json();
  if(!data.site?.branding||!data.site?.seo)throw Error("Unavailable");
  return {site:data.site,available:true};
 }catch{return {site:fallbackSite(),available:false}}
});
export function mayIndex(site:Site,available=true){return available&&process.env.ALLOW_SITE_INDEXING==="true"&&site.seo.indexable&&!site.controls.maintenance;}
export function metadataFor(site:Site,available:boolean,page?:ContentPage):Metadata{
 const seo=site.seo,canonical=seo.canonical,location=page?"/pages/"+page.slug:"/";
 const title=page?(page.seoTitle||page.title):seo.title,description=page?(page.seoDescription||page.body.slice(0,250)):seo.description;
 const image=page?.image||seo.shareImage;
 return {title,description,robots:{index:mayIndex(site,available),follow:mayIndex(site,available)},...(canonical?{metadataBase:new URL(canonical),alternates:{canonical:new URL(location,canonical).toString()}}:{}),...(site.branding.favicon?{icons:{icon:site.branding.favicon}}:{}),openGraph:{title,description,...(image&&(canonical||image.startsWith("https://"))?{images:[image.startsWith("https://")?image:new URL(image,canonical).toString()]}:{})}};
}
