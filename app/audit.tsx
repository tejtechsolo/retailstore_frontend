"use client";
import { useEffect, useState } from "react";
import { api, download, Row } from "./data";
export function AuditHistory({ root }: { root: boolean }) {
  const [pages, setPages] = useState<Row[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [action, setAction] = useState("");
  const [applied, setApplied] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [integrity, setIntegrity] = useState<Row>();
  async function run(fn: () => Promise<void>) {
    setBusy(true); setMessage("");
    try { await fn(); } catch (err) { setMessage((err as Error).message); }
    finally { setBusy(false); }
  }
  async function load(filter: string, cursor?: string) {
    const params = new URLSearchParams({limit:"100"});
    if (filter) params.set("action",filter);
    if (cursor) params.set("before",cursor);
    const data=await api("audit?"+params);
    setPages(p=>cursor?[...p,...data.events]:data.events);
    setNext(data.next);
    setApplied(filter);
  }
  useEffect(()=>{void run(()=>load(""));},[]);
  return <>
    <form onSubmit={e=>{e.preventDefault();void run(()=>load(action.trim()))}}>
      <label>Exact audit action<input value={action} onChange={e=>setAction(e.target.value)} placeholder="product.create"/></label>
      <button disabled={busy}>Filter audit</button>
    </form>
    <div className="title">
      <button disabled={busy} onClick={()=>run(()=>load(applied))}>Refresh history</button>
      <button disabled={busy||!pages.length} onClick={()=>run(()=>download("audit",["Time","Actor","Action","Outcome","Record","Previous/current","Sequence","Previous digest","Digest"],pages.map(e=>[e.occurredAt,e.actorId,e.action,e.outcome,e.resourceId,JSON.stringify(e.changes),e.sequence||"",e.previousDigest||"",e.digest||""])))}>Export loaded records</button>
      {root&&<button disabled={busy} onClick={()=>run(async()=>setIntegrity(await api("audit/verify",{})))}>Verify audit integrity</button>}
    </div>
    {message&&<p role="alert">{message}</p>}
    {integrity&&<article role="status">
      <b>{integrity.valid ? "Signed audit chain verified" : "Audit integrity check failed"}</b>
      <p>{integrity.checked} signed events checked · {integrity.legacy} legacy unsigned records
      {integrity.firstInvalid ? " · Check sequence "+integrity.firstInvalid : ""}</p>
    </article>}
    <p>{pages.length} records loaded</p>
    {pages.map(x=><article key={x._id}>
      <div>
        <b>{x.action} · {x.outcome}</b>
        <small>{new Date(x.occurredAt).toLocaleString()} · {x.actorId||"Guest"} · {x.resourceId}</small>
        <small>{x.sequence ? "Signed sequence "+x.sequence : "Legacy unsigned record"}</small>
        {x.changes?.map((c:Row)=><details key={c.field}><summary>{c.field}</summary><p>Previous</p><pre className="audit-value">{JSON.stringify(c.before,null,2)}</pre><p>Current</p><pre className="audit-value">{JSON.stringify(c.after,null,2)}</pre></details>)}
      </div>
    </article>)}
    {next&&<button disabled={busy} onClick={()=>run(()=>load(applied,next))}>Load older records</button>}
  </>;
}

export function StaffReset({ id, submit }:{id:string,submit:(body:Row,done:()=>void)=>void}) {
  const [open,setOpen] = useState(false);
  return <>
    <button onClick={()=>setOpen(!open)}>{open?"Cancel reset":"Reset credentials"}</button>
    {open&&<form onSubmit={e=>{
      e.preventDefault();
      const el=e.currentTarget, data=new FormData(el);
      if (!confirm("Reset this staff member's password and authenticator and revoke their sessions?")) return;
      submit({id,password:data.get("password")},()=>{el.reset();setOpen(false)});
    }}>
      <label>New temporary password<input name="password" type="password" minLength={14} maxLength={128} required autoComplete="new-password"/></label>
      <button>Confirm credential reset</button>
    </form>}
  </>;
}
