"use client";
import {useState} from "react";
import {Store} from "lucide-react";
import {price,type Row} from "./data";
import {theme,type Site,type SiteSection,type ContentPage} from "./site-types";

export function Brand({site}:{site:Site}){
 return <a href="/#shop" className="site-brand">{site.branding.logo?<img src={site.branding.logo} alt="" referrerPolicy="no-referrer"/>:<Store/>}{site.branding.name}</a>;
}
export function SiteLinks({links}:{links:Site["header"]}){return <>{links.map((link,i)=><a key={i} href={link.href} referrerPolicy="no-referrer">{link.label}</a>)}</>}
export function Announcement({site}:{site:Site}){
 if(!site.announcement.enabled)return null;
 return <div className="site-announcement">{site.announcement.link?<a href={site.announcement.link}>{site.announcement.text}</a>:site.announcement.text}</div>;
}
export function SiteFooter({site}:{site:Site}){
 const f=site.footer;if(!f.text&&!f.email&&!f.phone&&!f.address&&!f.links.length&&!f.social.length)return null;
 return <footer className="site-footer"><div><strong>{site.branding.name}</strong><p>{f.text}</p>{f.address&&<p>{f.address}</p>}{f.email&&<a href={"mailto:"+f.email}>{f.email}</a>}{f.phone&&<p>{f.phone}</p>}</div><nav aria-label="Footer"><SiteLinks links={f.links}/><SiteLinks links={f.social}/></nav></footer>;
}
function Banner({section,site}:{section:SiteSection;site:Site}){
 return <div className={section.type==="hero"?"hero cms-hero":"cms-banner"}><div>{section.type==="hero"&&<small>{site.branding.name}{site.branding.tagline?" · "+site.branding.tagline:""}</small>}{section.type==="hero"?<h1>{section.heading}</h1>:<h2>{section.heading}</h2>}{section.body&&<p>{section.body}</p>}{section.linkLabel&&section.linkHref&&<a className="cms-cta" href={section.linkHref}>{section.linkLabel}</a>}</div>{section.image&&<img src={section.image} alt={section.imageAlt||""} referrerPolicy="no-referrer"/>}</div>;
}
function BannerSlider({slides,site}:{slides:SiteSection[];site:Site}){
 const [active,setActive]=useState(0);const index=Math.min(active,slides.length-1);
 return <section className="cms-slider" aria-label="Promotional banners"><Banner section={slides[index]} site={site}/>{slides.length>1&&<nav aria-label="Banner controls"><button type="button" aria-label="Previous banner" onClick={()=>setActive((index+slides.length-1)%slides.length)}>Previous</button><span>{index+1} / {slides.length}</span><button type="button" aria-label="Next banner" onClick={()=>setActive((index+1)%slides.length)}>Next</button></nav>}</section>;
}
export function SiteHomepage({site,products,selectCategory,selectProduct,preview=false}:{site:Site;products:Row[];selectCategory?:(name:string)=>void;selectProduct?:(sku:string)=>void;preview?:boolean}){
 const sections=site.sections.filter(s=>s.enabled);const groups:(SiteSection|SiteSection[])[]=[];
 for(const section of sections){const prev=groups.at(-1);if(section.type==="banner"&&Array.isArray(prev))prev.push(section);else groups.push(section.type==="banner"?[section]:section)}
 return <div className="cms-home" style={preview?theme(site):undefined}>{groups.map(group=>{
  if(Array.isArray(group))return <BannerSlider key={group[0].id} slides={group} site={site}/>;
  const s=group;
  if(!["featured","categories"].includes(s.type))return <Banner key={s.id} site={site} section={s}/>;
  return <section key={s.id} className="cms-highlight"><h2>{s.heading}</h2>{s.body&&<p>{s.body}</p>}
   {s.type==="featured"?<div className="cms-featured">{s.skus.map(sku=>products.find(p=>p.sku===sku)).filter(Boolean).map(p=><button type="button" key={p!.sku} onClick={()=>selectProduct?.(p!.sku)} disabled={preview}>{p!.image&&<img src={p!.image} alt="" referrerPolicy="no-referrer"/>}<strong>{p!.name}</strong><span>{price(p!.retailPaise)} / piece</span></button>)}</div>:<nav aria-label={s.heading}>{s.categories.map(c=><button type="button" key={c} disabled={preview} onClick={()=>selectCategory?.(c)}>{c}</button>)}</nav>}{s.linkLabel&&s.linkHref&&<a href={s.linkHref}>{s.linkLabel}</a>}
  </section>;
 })}</div>;
}
export function PageContent({site,page}:{site:Site;page:ContentPage}){
 return <div className="site-frame" style={theme(site)}><Announcement site={site}/><header><Brand site={site}/><nav><SiteLinks links={site.header}/><a href="/#shop">Shop</a></nav></header><main><article className="cms-page"><h1>{page.title}</h1>{page.image&&<img src={page.image} alt={page.imageAlt||""} referrerPolicy="no-referrer"/>}<div className="cms-copy">{page.body}</div></article></main><SiteFooter site={site}/></div>;
}
