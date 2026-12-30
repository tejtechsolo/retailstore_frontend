"use client";
import {useEffect,useState} from "react";
import {api,type Row} from "./data";
export function EmailDelivery({onVerified}:{onVerified:()=>void}){
  const [data,setData]=useState<Row|null>(null),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[sent,setSent]=useState(false),[code,setCode]=useState("");
  useEffect(()=>{api("integrations/smtp").then(d=>{setData(d);setSent(!!d.pending)}).catch(e=>setMessage((e as Error).message))},[]);
  async function send(){if(busy)return;setBusy(true);setMessage("");setCode("");try{await api("integrations/smtp/send",{});setSent(true);setMessage("Check the registered Super Admin mailbox for the six-digit delivery confirmation code.")}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
  async function verify(e:React.FormEvent){e.preventDefault();if(busy)return;setBusy(true);setMessage("");try{const result=await api("integrations/smtp/verify",{code});setData(result);setSent(false);setCode("");setMessage("Email delivery confirmed. You can now enable staff email verification in Settings.");onVerified()}catch(e){setMessage((e as Error).message)}finally{setBusy(false)}}
  return <section className="panel" aria-label="Email delivery verification">
    <h3>Email delivery verification</h3><p>SMTP credentials stay in Vercel. Confirm that messages actually reach the registered Super Admin before enabling email OTP.</p>
    {data&&<p><strong>{data.verified?"Delivery verified":data.configured?"Delivery not yet verified":"SMTP not configured"}</strong>{data.verifiedAt&&<> · {new Date(data.verifiedAt).toLocaleString()}</>}</p>}
    <button type="button" disabled={!data?.configured||busy} onClick={()=>void send()}>{busy?"Please wait…":"Send delivery test"}</button>
    {sent&&<form onSubmit={verify}><label>Delivery confirmation code<input name="deliveryCode" inputMode="numeric" autoComplete="one-time-code" value={code} onChange={e=>setCode(e.target.value)} maxLength={6} pattern="[0-9]{6}" required/></label><button disabled={busy}>Confirm delivery</button></form>}
    <p role="status">{message}</p>
  </section>
}
