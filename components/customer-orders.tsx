'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';

type Order={id:string;order_number:string;invoice_number?:string|null;status:string;payment_status?:string;grand_total:number;created_at:string};
export function CustomerOrders(){
 const [orders,setOrders]=useState<Order[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{(async()=>{try{const {data}=await supabase?.auth.getSession()||{data:{session:null}};if(!data.session){location.href='/login?next=%2Faccount%2Forders';return}const r=await fetch('/api/account/orders',{headers:{Authorization:'Bearer '+data.session.access_token}});const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load your orders.');setOrders(d.orders||[])}catch(e:any){setError(e.message||'Something went wrong.')}finally{setLoading(false)}})()},[]);
 const money=(v:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(Number(v||0));
 return <section className="orders-page-panel glass">
  <div className="orders-page-heading"><div><span className="eyebrow">✦ YOUR AURIX PURCHASES</span><h2>My orders</h2><p>Track your purchases and keep your invoices ready whenever you need them.</p></div><Link className="btn" href="/account">← My account</Link></div>
  {loading?<div className="orders-state"><span className="orders-loader"/>Loading your orders…</div>:error?<div className="orders-state orders-error">{error}<button className="btn" onClick={()=>location.reload()}>Try again</button></div>:orders.length===0?<div className="orders-empty"><span>⌑</span><h3>No orders yet</h3><p>Your confirmed purchases will appear here. Once you place an order, you can track its status and download its invoice from this page.</p><Link className="btn gold" href="/shop">Explore AURIX →</Link></div>:<div className="orders-list">{orders.map(o=><article className="order-card glass" key={o.id}>
   <div className="order-card-top"><div><small>ORDER PLACED</small><b>{new Date(o.created_at).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})}</b></div><div><small>ORDER NUMBER</small><b>{o.order_number||'—'}</b></div><div><small>TOTAL</small><b>{money(o.grand_total)}</b></div><span className={'order-status status-'+String(o.status||'pending').toLowerCase().replace(/[^a-z]+/g,'-')}>{String(o.status||'pending').replaceAll('_',' ')}</span></div>
   <div className="order-card-bottom"><div><strong>{o.invoice_number?'Invoice '+o.invoice_number:'Order '+o.order_number}</strong><small>Payment: {String(o.payment_status||'pending').replaceAll('_',' ')}</small></div><Link className="btn" href={'/account/orders/'+encodeURIComponent(o.id)}>View details →</Link>{['confirmed','processing','shipped','delivered'].includes(String(o.status).toLowerCase())?<Link className="btn gold" href={'/account/orders/'+encodeURIComponent(o.id)+'?invoice=1'}>↓ Download invoice</Link>:<small className="invoice-pending-note">Invoice download unlocks after order confirmation.</small>}</div>
  </article>)}</div>}
 </section>
}
