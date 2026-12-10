'use client';
import {useEffect,useState,type FormEvent} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
type Detail={order:any;items:any[];shipments?:any[];returnRequests?:any[]};
export function CustomerInvoice({orderId}:{orderId:string}){
 const [data,setData]=useState<Detail|null>(null),[loading,setLoading]=useState(true),[error,setError]=useState(''),[returnType,setReturnType]=useState('return'),[returnReason,setReturnReason]=useState(''),[returnDetails,setReturnDetails]=useState(''),[returnBusy,setReturnBusy]=useState(false),[returnMessage,setReturnMessage]=useState('');
 useEffect(()=>{(async()=>{try{const {data:sessionData}=await supabase?.auth.getSession()||{data:{session:null}};if(!sessionData.session){location.href='/login?next='+encodeURIComponent('/account/orders/'+orderId);return}const r=await fetch('/api/account/orders/'+encodeURIComponent(orderId),{headers:{Authorization:'Bearer '+sessionData.session.access_token}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load this order.');setData(d)}catch(e:any){setError(e.message||'Unable to load this invoice.')}finally{setLoading(false)}})()},[orderId]);
 const money=(v:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(v||0));
 const safeTrackingUrl=(value:string)=>{try{const url=new URL(value);return url.protocol==='https:'?url.toString():''}catch{return ''}};
 async function submitReturn(event:FormEvent){event.preventDefault();setReturnBusy(true);setReturnMessage('');try{const {data:sessionData}=await supabase?.auth.getSession()||{data:{session:null}};if(!sessionData.session)throw new Error('Please sign in again.');const response=await fetch('/api/account/orders/'+encodeURIComponent(orderId)+'/returns',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+sessionData.session.access_token},body:JSON.stringify({request_type:returnType,reason:returnReason,details:returnDetails})});const payload=await response.json();if(!response.ok)throw new Error(payload.error||'Unable to submit your request.');setData(old=>old?{...old,returnRequests:[payload.request,...(old.returnRequests||[])]}:old);setReturnReason('');setReturnDetails('');setReturnMessage('Your request has been submitted. The AURIX team will review it and update its status here.');}catch(error:any){setReturnMessage(error.message||'Unable to submit your request.')}finally{setReturnBusy(false)}}

 if(loading)return <section className="orders-state glass">Loading order details…</section>;
 if(error||!data)return <section className="orders-state glass orders-error">{error||'Order not found.'}<Link className="btn" href="/account/orders">Back to my orders</Link></section>;
 const o=data.order||{},a=o.shipping_address||{},bill=o.billing_address||a;
 const addressText=(x:any)=>[x?.line1,x?.line2,x?.city,x?.state,x?.postal_code,x?.country].filter(Boolean).join(', ');
 const status=String(o.status||'pending').toLowerCase();
 const stages=['pending','confirmed','processing','packed','shipped','out_for_delivery','delivered'];
 const currentStage=stages.indexOf(status);
 const terminal=['cancelled','refunded','returned'].includes(status);
 const shipments=data.shipments||[];
 const requests=data.returnRequests||[];
 const delivered=status==='delivered';
 const showReturns=delivered||requests.length>0;
 return <section className="invoice-page-wrap">
  <div className="order-tracking-panel glass">
   <div className="order-tracking-heading"><div><span className="eyebrow">✦ ORDER JOURNEY</span><h2>Track your order</h2><p>Order {o.order_number||'—'} · {new Date(o.created_at).toLocaleDateString('en-IN')}</p></div><span className={'order-status status-'+status}>{status.replaceAll('_',' ')}</span></div>
   {terminal?<p className="tracking-terminal-note">This order is marked as {status.replaceAll('_',' ')}.</p>:<ol className="order-tracking-steps">{stages.map((stage,index)=><li key={stage} className={index<=currentStage?'completed':''}><span>{index<currentStage?'✓':index+1}</span><b>{stage.replaceAll('_',' ')}</b>{stage==='shipped'&&o.shipped_at?<small>{new Date(o.shipped_at).toLocaleDateString('en-IN')}</small>:null}{stage==='delivered'&&o.delivered_at?<small>{new Date(o.delivered_at).toLocaleDateString('en-IN')}</small>:null}</li>)}</ol>}
   {(shipments.length>0||o.tracking_number)&&<div className="shipment-details">{shipments.map((shipment:any)=><div className="shipment-row" key={shipment.id}><span><b>{shipment.courier||o.courier_name||'Courier'}</b><small>{shipment.tracking_number||o.tracking_number||'Tracking number pending'} · {String(shipment.status||'pending').replaceAll('_',' ')}</small></span>{safeTrackingUrl(shipment.tracking_url)&&<a className="btn gold" href={safeTrackingUrl(shipment.tracking_url)} target="_blank" rel="noreferrer">Track shipment ↗</a>}</div>)}{shipments.length===0&&<div className="shipment-row"><span><b>{o.courier_name||'Courier details'}</b><small>{o.tracking_number||'Tracking number will appear once dispatched.'}</small></span></div>}</div>}
  </div>
  <div className="invoice-page-toolbar"><Link className="btn" href="/account/orders">← All orders</Link><button className="btn gold" onClick={()=>window.print()}>↓ Download invoice PDF</button></div>
  <article className="invoice-paper glass" id="aurix-invoice">
   <header className="invoice-top"><img src="/brand/aurix-logo.png" alt="AURIX"/><div><span>ORDER INVOICE</span><h1>{o.invoice_number||o.invoice_no||'Invoice'}</h1><small>Order {o.order_number||'—'}</small></div></header>
   <div className="invoice-meta"><div><b>Bill to</b><p>{o.customer_name||'Customer'}<br/>{o.email||''}<br/>{o.phone||''}<br/>{addressText(bill)}</p></div><div><b>Ship to</b><p>{o.customer_name||'Customer'}<br/>{addressText(a)}</p><small>Order date: {o.created_at?new Date(o.created_at).toLocaleDateString('en-IN'): '—'}</small></div></div>
   <div className="invoice-status"><span>Order status: <b>{String(o.status||'pending').replaceAll('_',' ')}</b></span><span>Payment: <b>{String(o.payment_status||'pending').replaceAll('_',' ')}</b></span><span>Payment method: <b>{o.payment_method||'—'}</b></span></div>
   <table className="invoice-table"><thead><tr><th>Item</th><th>Qty</th><th>Unit price</th><th>Amount</th></tr></thead><tbody>{data.items.map((it:any,i:number)=><tr key={it.id||i}><td>{it.product_name||it.name||it.title||'Product'}{it.variant_name?' · '+it.variant_name:''}{it.sku?<small className="invoice-item-sku">SKU: {it.sku}</small>:null}</td><td>{it.quantity||1}</td><td>{money(it.unit_price??it.price??0)}</td><td>{money(it.line_total??it.total??Number(it.unit_price??it.price??0)*Number(it.quantity||1))}</td></tr>)}</tbody><tfoot><tr><td colSpan={3}>Subtotal</td><td>{money(o.subtotal)}</td></tr><tr><td colSpan={3}>Discount</td><td>−{money(o.discount_total)}</td></tr><tr><td colSpan={3}>Shipping</td><td>{money(o.shipping_total)}</td></tr><tr className="invoice-grand-total"><td colSpan={3}>Grand total</td><td>{money(o.grand_total)}</td></tr></tfoot></table>
   <div className="invoice-note"><b>Thank you for choosing AURIX.</b><small>Rishabh Web & Digital Operations · AURIX</small></div>
  </article>
  {showReturns&&<section className="order-return-panel glass">
   <div><span className="eyebrow">✦ AFTER-SALES SUPPORT</span><h2>Returns & exchanges</h2><p>Submit a request for this delivered order. The store team will review eligibility and confirm the next steps. Requests currently apply to the complete order.</p></div>
   {requests.length>0&&<div className="return-request-list">{requests.map((request:any)=><article className="return-request-card" key={request.id}><div><b>{String(request.request_type).replaceAll('_',' ')} request</b><span className={'return-request-status status-'+String(request.status).replace(/[^a-z]+/g,'-')}>{String(request.status).replaceAll('_',' ')}</span></div><p>{request.reason}{request.details?' · '+request.details:''}</p>{request.resolution_note&&<small>Store update: {request.resolution_note}</small>}<small>Submitted {new Date(request.created_at).toLocaleDateString('en-IN')}</small></article>)}</div>}
   {!delivered?<p className="account-feedback">A return or exchange request can be submitted after delivery is confirmed.</p>:requests.some((request:any)=>['requested','approved','pickup_scheduled','received'].includes(request.status))?<p className="account-feedback">An active request is already being reviewed for this order.</p>:<form className="return-request-form" onSubmit={submitReturn}>
    <label>Request type<select value={returnType} onChange={event=>setReturnType(event.target.value)}><option value="return">Return</option><option value="exchange">Exchange</option><option value="refund">Refund</option></select></label>
    <label>Reason<select required value={returnReason} onChange={event=>setReturnReason(event.target.value)}><option value="">Choose a reason</option><option>Damaged or defective item</option><option>Wrong item received</option><option>Missing item</option><option>Quality concern</option><option>Product not as described</option><option>Changed my mind</option><option>Other</option></select></label>
    <label className="wide">Additional details (optional)<textarea rows={3} maxLength={2000} value={returnDetails} onChange={event=>setReturnDetails(event.target.value)} placeholder="Share any details that will help our team review your request."/></label>
    <button className="btn gold" disabled={returnBusy||!returnReason}>{returnBusy?'Submitting…':'Submit request →'}</button>
   </form>}
   {returnMessage&&<p className="account-feedback" role="status">{returnMessage}</p>}
  </section>}
 </section>
}
