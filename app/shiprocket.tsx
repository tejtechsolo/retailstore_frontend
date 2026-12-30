"use client";
import {useState} from "react";
import {api,price,type Row} from "./data";

export function CarrierBooking({order,configured,refresh}:{order:Row,configured:boolean,refresh:()=>Promise<void>}){
  const [quote,setQuote]=useState<Row|null>(null),[selected,setSelected]=useState(""),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const booking=order.courierBooking;
  const eligible=order.status==="Confirmed"&&order.total>0&&order.paid===order.total&&!order.credited&&!order.refund&&!order.refunded&&(!order.gatewayOrder||!!order.paymentId)&&!order.shipment;
  if(!booking&&(!configured||!eligible))return null;
  async function perform(action:string,body:Row){
    if(busy)return;
    setBusy(true);setMessage("");
    try{
      const result=await api("shipping/shiprocket/"+action,{id:order.id,version:order.updatedAt,...body});
      if(action==="quote"){setQuote({...result,version:order.updatedAt});setSelected("");setMessage("Select a courier below.");}
      else{setQuote(null);setMessage("Provider status updated.");}
    }catch(e){setMessage((e as Error).message);}
    finally{if(action!=="quote"){try{await refresh();}catch{setMessage("Refresh the order to check its current status before retrying.");}}setBusy(false)}
  }
  const validQuote=quote&&quote.version===order.updatedAt&&quote.expires>Date.now();
  return <details className="panel">
    <summary>Shiprocket delivery</summary>
    {booking?<><p>Booking: <strong>{booking.state}</strong>{booking.reference?" · "+booking.reference:""}</p>
      {booking.orderId&&<p>Provider order: {booking.orderId} · Shipment: {booking.shipmentId}</p>}
      {booking.courierMismatch&&<p role="alert">The assigned courier differs from the selected or confirmed courier. Verify the booking in Shiprocket before handoff.</p>}
      {["creating","assigning","created"].includes(booking.state)&&<p>Do not create a duplicate booking. Check the provider dashboard and use reconciliation. If an unassigned shipment exists, assign it there before refreshing.</p>}
      {!["Cancelled","Returned"].includes(order.status)&&<button disabled={busy} type="button" onClick={()=>void perform("reconcile",{})}>Refresh carrier status / reconcile</button>}
    </>:<>
      <p>For a confirmed, fully paid domestic order. Verify the consignee details and actual packed dimensions. Provider rates are estimates; booking can debit the courier wallet.</p>
      <form onSubmit={e=>{
        e.preventDefault();const f=new FormData(e.currentTarget);
        const parcel:Row=Object.fromEntries(f);for(const key of ["length","breadth","height","weight"])parcel[key]=Number(parcel[key]);
        void perform("quote",{parcel});
      }}>
        <label>Pickup location code<input name="pickupLocation" required maxLength={100}/></label>
        <label>Pickup PIN<input name="pickupPincode" required inputMode="numeric" pattern="[1-9][0-9]{5}"/></label>
        <label>First name<input name="firstName" required maxLength={80} defaultValue={String(order.name||"").split(" ")[0]}/></label>
        <label>Last name<input name="lastName" maxLength={80} defaultValue={String(order.name||"").split(" ").slice(1).join(" ")}/></label>
        <label>Delivery address<input name="address" required maxLength={190} defaultValue={order.address}/></label>
        <label>City<input name="city" required maxLength={30}/></label>
        <label>State<input name="state" required maxLength={50}/></label>
        <label>Delivery PIN<input name="pincode" defaultValue={order.deliveryPin||""} required inputMode="numeric" pattern="[1-9][0-9]{5}"/></label>
        <label>Recipient email<input name="email" type="email" required maxLength={150} defaultValue={String(order.contact||"").includes("@")?order.contact:""}/></label>
        <label>Recipient phone<input name="phone" required inputMode="tel" pattern="[6-9][0-9]{9}" defaultValue={/^[6-9]\d{9}$/.test(order.contact||"")?order.contact:""}/></label>
        {([["length","Length (cm)",200],["breadth","Width (cm)",200],["height","Height (cm)",200],["weight","Weight (kg)",50]] as const).map(([key,label,max])=><label key={key}>{label}<input name={key} type="number" min=".01" max={max} step=".01" required/></label>)}
        <button disabled={busy}>Get shipping rates</button>
      </form>
      {validQuote&&<div>
        <label>Select courier<select value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Choose a courier</option>{quote.options.map((x:Row)=><option key={x.courierId} value={x.courierId}>{x.name} · {price(x.paise)}{x.eta?" · "+x.eta:""}</option>)}</select></label>
        {!quote.bookingEnabled&&<p>Quotes only. The deployment has not enabled shipment booking.</p>}
        <button type="button" disabled={busy||!selected||!quote.bookingEnabled} onClick={()=>{if(confirm("Create a prepaid courier order? AWB assignment may debit your courier wallet. Verify recipient and parcel details before confirming."))void perform("book",{quoteId:quote.quoteId,courierId:Number(selected),confirm:true});}}>Book shipment</button>
      </div>}
    </>}
    <p role="status">{busy?"Contacting provider…":message}</p>
  </details>
}
