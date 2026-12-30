"use client";
import {useEffect,useState} from "react";
import {api,type Row} from "./data";
import {Activation} from "./activation";
import {EmailDelivery} from "./email-delivery";

type Group="razorpay"|"courier"|"shiprocket";
type Source="environment"|"encrypted"|"disabled";
const groups:Record<Group,{title:string,description:string,fields:[string,string][]}>={
  razorpay:{title:"Razorpay",description:"Payment gateway credentials and signed payment notifications.",fields:[["RAZORPAY_KEY_ID","Key ID"],["RAZORPAY_KEY_SECRET","Key secret"],["RAZORPAY_WEBHOOK_SECRET","Webhook signing secret"]]},
  shiprocket:{title:"Shiprocket",description:"Optional domestic parcel booking using a dedicated API user and channel. Booking must also be enabled on the backend deployment.",fields:[["SHIPROCKET_EMAIL","API user email"],["SHIPROCKET_PASSWORD","API user password"],["SHIPROCKET_CHANNEL_ID","Channel ID"]]},
  courier:{title:"Courier webhook",description:"Signing secret for the authenticated courier-status adapter. For external carriers and signed tracking updates.",fields:[["SHIPMENT_WEBHOOK_SECRET","Webhook signing secret"]]},
};
const sourceLabels:Record<Source,string>={environment:"Vercel / environment defaults",encrypted:"Encrypted admin override",disabled:"Disabled"};
function ProviderForm({group,settings,onSaved}: {group:Group,settings:Row,onSaved:(value:Row)=>void}){
  const item=groups[group], current=(settings[`${group}Source`]||"environment") as Source;
  const [source,setSource]=useState<Source>(current),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const locked=group==="razorpay"&&settings.paymentLocked;
  async function submit(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault();if(busy)return;setBusy(true);setMessage("");
    const form=e.currentTarget,data=new FormData(form);
    const values=Object.fromEntries(item.fields.filter(([key])=>source==="encrypted"&&String(data.get(key)||"")).map(([key])=>[key,String(data.get(key))]));
    try{const result=await api("integrations",{revision:settings.revision,group,source,values,password:String(data.get("password")),code:String(data.get("code"))});onSaved(result);setMessage("Saved. Run the connection check before use.")}
    catch(error){setMessage((error as Error).message)}finally{form.reset();setSource(current);setBusy(false)}
  }
  return <section className="panel" aria-label={item.title}>
    <h3>{item.title}</h3><p>{item.description}</p>
    <p><strong>Current:</strong> {sourceLabels[current]}</p>
    {locked&&<p>Payment account locked after payment activity. The account ID cannot be replaced or disabled until reconciliation.</p>}
    <form onSubmit={submit}>
      <label>Configuration source<select value={source} onChange={e=>setSource(e.target.value as Source)} disabled={busy||!settings.storageReady}>
        <option value="environment">Use environment defaults</option><option value="encrypted">Manage encrypted credentials here</option><option value="disabled" disabled={locked}>Disable integration</option>
      </select></label>
      {source==="encrypted"&&item.fields.map(([key,label])=><label key={key}>{label} · {settings[`${group}Fields`]?.[key]?"Configured":"Not configured"}<input name={key} type="password" autoComplete="new-password" autoCapitalize="none" spellCheck={false} maxLength={512} placeholder={settings[`${group}Fields`]?.[key]?"Leave blank to keep current value":"Enter credential"} required={!settings[`${group}Fields`]?.[key]} disabled={busy||!settings.storageReady}/></label>)}
      <label>Confirm your password<input type="password" autoComplete="current-password" name="password" maxLength={128} required disabled={busy||!settings.storageReady}/></label>
      <label>New authenticator code<input name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required disabled={busy||!settings.storageReady}/></label>
      <button disabled={busy||!settings.storageReady}>{busy?"Saving…":"Save integration"}</button>
    </form>
    <p role="status">{message}</p>
  </section>
}
export function IntegrationSettings({onMailVerified}:{onMailVerified:()=>void}){
  const [settings,setSettings]=useState<Row|null>(null),[error,setError]=useState(""),[notice,setNotice]=useState("");
  async function refresh(){setError("");try{setSettings(await api("integrations"))}catch(e){setError((e as Error).message)}}
  useEffect(()=>{void refresh()},[]);
  return <>
    <section className="panel"><h2>Integrations</h2><p>Credentials are write-only and encrypted on the server. The current payment mode is fixed by the deployment. MongoDB and SMTP remain in Vercel; never enter database or mail passwords here.</p>
    {settings&&<p>Payment mode: <strong>{settings.paymentMode}</strong> · {settings.storageReady?"Encrypted storage ready":"Encryption key not configured in Vercel"}</p>}
    {error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
    <button type="button" onClick={()=>void refresh()}>Refresh settings</button></section>
    {settings&&(<>{(Object.keys(groups) as Group[]).map(group=><ProviderForm key={`${group}-${settings.revision}`} group={group} settings={settings} onSaved={value=>{setSettings(value);setNotice("Integration saved. Run the connection check before using it.")}}/>)}</>)}
    <EmailDelivery onVerified={onMailVerified}/>
    <Activation/>
  </>
}
