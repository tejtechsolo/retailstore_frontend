import type {MetadataRoute} from "next";
import {getSite,mayIndex} from "./server-site";
export const dynamic="force-dynamic";
export default async function robots():Promise<MetadataRoute.Robots>{
 const {site,available}=await getSite();return mayIndex(site,available)?{rules:{userAgent:"*",allow:"/",disallow:["/api/"]},...(site.seo.canonical?{sitemap:new URL("/sitemap.xml",site.seo.canonical).toString()}:{})}:{rules:{userAgent:"*",disallow:"/"}};
}
