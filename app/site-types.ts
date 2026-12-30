export type SiteLink={label:string;href:string};
export type SiteSection={id:string;type:"hero"|"banner"|"featured"|"categories"|"text"|"promotion";enabled:boolean;heading:string;body:string;image:string;imageAlt?:string;linkLabel:string;linkHref:string;skus:string[];categories:string[]};
export type ContentPage={slug:string;title:string;body:string;image:string;imageAlt?:string;seoTitle:string;seoDescription:string;enabled:boolean};
export type DeliveryZone={name:string;prefixes:string[];feePaise:number;minimumPaise:number;freeAbovePaise:number};
export type Coupon={code:string;enabled:boolean;type:"percent"|"fixed";value:number;minimumPaise:number;maxDiscountPaise:number;start:string;end:string};
export type Site={
  branding:{name:string;logo:string;favicon:string;primary:string;accent:string;font:"system"|"serif"|"rounded";tagline:string};
  announcement:{enabled:boolean;text:string;link:string};
  sections:SiteSection[];header:SiteLink[];
  footer:{text:string;email:string;phone:string;address:string;links:SiteLink[];social:SiteLink[]};
  pages:ContentPage[];
  seo:{title:string;description:string;canonical:string;shareImage:string;indexable:boolean};
  controls:{maintenance:boolean;maintenanceMessage:string;checkoutEnabled:boolean;wishlist:boolean;customerLogin:boolean;showCatalog:boolean};
  shipping:{enabled:boolean;minimumPaise:number;defaultFeePaise:number;freeAbovePaise:number;gst:number;requireZone:boolean;zones:DeliveryZone[]};
  coupons?:Coupon[];couponEnabled?:boolean;
};
export function fallbackSite(company="Stock & Snack"):Site{
 return {branding:{name:company,logo:"",favicon:"",primary:"#103c31",accent:"#dbf68a",font:"system",tagline:"Wholesale"},announcement:{enabled:false,text:"",link:""},sections:[{id:"00000000-0000-4000-8000-000000000001",type:"hero",enabled:true,heading:"From single pieces to full cases.",body:"Choose your quantities. See your bulk rate before checkout.",image:"",imageAlt:"",linkLabel:"",linkHref:"",skus:[],categories:[]}],header:[],footer:{text:"",email:"",phone:"",address:"",links:[],social:[]},pages:[],seo:{title:company,description:"Retail and wholesale management",canonical:"",shareImage:"",indexable:false},controls:{maintenance:false,maintenanceMessage:"The store is temporarily unavailable. Please check back soon.",checkoutEnabled:true,wishlist:true,customerLogin:true,showCatalog:true},shipping:{enabled:false,minimumPaise:0,defaultFeePaise:0,freeAbovePaise:0,gst:0,requireZone:false,zones:[]},coupons:[]};
}
export function theme(site:Site):React.CSSProperties{
 return {"--site-primary":site.branding.primary,"--site-accent":site.branding.accent,"--site-font":site.branding.font==="serif"?"Georgia, serif":site.branding.font==="rounded"?'"Trebuchet MS", system-ui':"system-ui"} as React.CSSProperties;
}
