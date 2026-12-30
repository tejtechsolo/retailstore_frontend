import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import { spawn } from "node:child_process";
import { randomBytes, createHmac } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import {fallbackSite} from "../app/site-types.ts";

test("Next proxy replaces secret, preserves signed bytes, cookies, query and rejects oversized requests", async () => {
  const secret = randomBytes(32).toString("hex");
  const protectionBypass = randomBytes(24).toString("hex");
  let received;
  const site=fallbackSite("Dynamic SEO Store");site.seo={title:"Dynamic SEO Store",description:"Published SEO description",canonical:"https://store.example.invalid/",shareImage:"",indexable:true};site.pages=[{slug:"about",title:"About this store",body:"Published content only",image:"",seoTitle:"About SEO title",seoDescription:"About description",enabled:true}];
  const mock = http.createServer(async(req,res)=>{
    const chunks=[];
    for await(const chunk of req) chunks.push(chunk);
    received={url:req.url,headers:req.headers,body:Buffer.concat(chunks)};
    if(req.url==="/api/site"){res.writeHead(200,{"content-type":"application/json"});res.end(JSON.stringify({site}));return;}
    res.setHeader("set-cookie",["sn=example; HttpOnly; Secure; SameSite=Strict","buyer=example2; HttpOnly; Secure; Path=/api"]);
    res.setHeader("cache-control","no-store");
    res.writeHead(200,{"content-type":"application/json"});
    res.end('{"ok":true}');
  });
  await new Promise(resolve=>mock.listen(0,"127.0.0.1",resolve));
  const port=3101;
  const next = spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","127.0.0.1","-p",String(port)],{
    env:{...process.env, API_ORIGIN:"http://127.0.0.1:"+mock.address().port,API_PROXY_SECRET:secret,API_PROTECTION_BYPASS:protectionBypass,ALLOW_SITE_INDEXING:"true"},stdio:"inherit",
  });
  const base="http://127.0.0.1:"+port;
  try{
    for(let i=0;i<40;i++){
      if(await fetch(base).then(r=>r.ok).catch(()=>false))break;
      await delay(250);
    }
    const html=await fetch(base).then(r=>r.text());assert.match(html,/<title>Dynamic SEO Store<\/title>/);
    const about=await fetch(base+"/pages/about").then(r=>r.text());assert.match(about,/About SEO title/);assert.match(about,/Published content only/);
    assert.equal((await fetch(base+"/pages/missing")).status,404);
    const sitemap=await fetch(base+"/sitemap.xml").then(r=>r.text());assert.match(sitemap,/https:\/\/store.example.invalid\/pages\/about/);
    const robots=await fetch(base+"/robots.txt").then(r=>r.text());assert.match(robots,/Sitemap: https:\/\/store.example.invalid\/sitemap.xml/);
    const payload='{"event": "payment.captured", "x": 1}';
    const sig=createHmac("sha256",secret).update(payload).digest("hex");
    const r=await fetch(base+"/api/pay/webhook?source=provider",{method:"POST",headers:{"content-type":"application/json","x-razorpay-signature":sig,"x-stock-proxy-secret":"spoofed","x-vercel-protection-bypass":"spoofed","x-stock-client-ip":"203.0.113.99"},body:payload});
    assert.equal(r.status,200);
    assert.equal(received.url,"/api/pay/webhook?source=provider");
    assert.equal(received.body.toString(),payload);
    assert.equal(received.headers["x-razorpay-signature"],sig);
    assert.equal(received.headers["x-stock-proxy-secret"],secret);
    assert.equal(received.headers["x-vercel-protection-bypass"],protectionBypass);
    assert.equal(received.headers["x-stock-client-ip"],undefined);
    assert.equal(r.headers.getSetCookie().length,2);
    assert.equal(r.headers.get("cache-control"),"no-store");
    const tooBig=await fetch(base+"/api/orders",{method:"POST",headers:{"content-type":"application/json"},body:"x".repeat(1024*1024+1)});
    assert.equal(tooBig.status,413);
  }finally{
    next.kill("SIGTERM");
    mock.close();
  }
});
