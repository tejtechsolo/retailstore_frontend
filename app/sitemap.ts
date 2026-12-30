import type {MetadataRoute} from "next";
import {getSite,mayIndex} from "./server-site";
export const dynamic="force-dynamic";
export default async function sitemap():Promise<MetadataRoute.Sitemap>{
 const {site,available}=await getSite();if(!mayIndex(site,available)||!site.seo.canonical)return [];
 return ["/",...site.pages.filter(p=>p.enabled).map(p=>"/pages/"+p.slug)].map(path=>({url:new URL(path,site.seo.canonical).toString()}));
}
