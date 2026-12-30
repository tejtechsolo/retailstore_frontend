"use client";
import {useState} from "react";
import {api, type Row} from "./data";

const labels:Record<string,string>={database:"MongoDB",smtp:"Email SMTP",razorpay:"Razorpay",shipment:"Courier webhook",shiprocket:"Shiprocket API"};
const statuses:Record<string,string>={connected:"Connected",authenticated:"Authentication passed",not_configured:"Not configured",invalid_configuration:"Invalid configuration",failed:"Connection failed",signature_configured:"Signing configured; delivery not verified"};
export function Activation(){
  const [result,setResult]=useState<Row|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState("");
  async function check(){
    setBusy(true);setError("");setResult(null);
    try{setResult(await api("integrations/check",{}))}catch(e){setError((e as Error).message)}finally{setBusy(false)}
  }
  return <section aria-label="Integration activation" className="panel">
    <h3>Integration checks</h3>
    <p>Verify configured connections without sending email, charging customers or booking shipments. Test delivery separately before launch.</p>
    <button type="button" disabled={busy} onClick={()=>void check()}>{busy?"Checking…":"Check connections"}</button>
    <div aria-live="polite">{error&&<p role="alert">{error}</p>}{result&&<><p>Payment mode: {result.paymentMode}</p>{Object.entries(labels).map(([key,label])=><p key={key}><strong>{label}: </strong>{statuses[result[key]]||"Unknown"}</p>)}</>}</div>
  </section>
}
