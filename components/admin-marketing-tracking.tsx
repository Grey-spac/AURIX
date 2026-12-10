'use client';

import { useCallback, useEffect, useState } from 'react';

type Integration = { id?: string; provider: string; public_config: Record<string,string>; is_enabled: boolean; updated_at?: string };
type EventSetting = { event_key: string; google_ads_enabled: boolean; meta_enabled: boolean; ga4_enabled: boolean; google_ads_conversion_label: string | null; conversion_value: number | null; currency_code: string };
type VerificationTag = { id?: string; provider: string; meta_name: string; content: string; environment: string; is_enabled: boolean };
const providers = [
 {key:'google_tag_manager',name:'Google Tag Manager',desc:'Container loading and tag deployment.',fields:[['container_id','Container ID','GTM-XXXXXXX'],['environment','Environment','all']]},
 {key:'ga4',name:'Google Analytics 4',desc:'Measurement ID and ecommerce analytics.',fields:[['measurement_id','Measurement ID','G-XXXXXXXXXX']]},
 {key:'google_ads',name:'Google Ads',desc:'Conversion ID and event-specific conversion labels.',fields:[['conversion_id','Conversion ID','AW-123456789']]},
 {key:'meta_pixel',name:'Meta Pixel',desc:'Browser-side Meta Pixel configuration.',fields:[['pixel_id','Pixel ID','123456789012345']]},
 {key:'meta_capi',name:'Meta Conversions API',desc:'Paused until server-verifiable advertising consent and consent evidence logging are implemented.',fields:[['pixel_id','Pixel ID','123456789012345']]},
] as const;
const eventNames=['purchase','add_to_cart','begin_checkout','add_payment_info','sign_up','login','generate_lead','contact','search','view_item','view_item_list'];
const blankEvents=():EventSetting[]=>eventNames.map(event_key=>({event_key,google_ads_enabled:false,meta_enabled:false,ga4_enabled:true,google_ads_conversion_label:null,conversion_value:null,currency_code:'INR'}));
const blankTags=():VerificationTag[]=>[
 {provider:'google',meta_name:'google-site-verification',content:'',environment:'all',is_enabled:true},
 {provider:'bing',meta_name:'msvalidate.01',content:'',environment:'all',is_enabled:true},
 {provider:'pinterest',meta_name:'p:domain_verify',content:'',environment:'all',is_enabled:true},
 {provider:'facebook',meta_name:'facebook-domain-verification',content:'',environment:'all',is_enabled:true},
];
export function AdminMarketingTracking({token}:{token:string}) {
 const [items,setItems]=useState<Integration[]>([]);
 const [events,setEvents]=useState<EventSetting[]>(blankEvents());
 const [tags,setTags]=useState<VerificationTag[]>(blankTags());
  const [loading,setLoading]=useState(true),[saving,setSaving]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 const load=useCallback(async()=>{
  setLoading(true);setError('');
  try { const r=await fetch('/api/admin/marketing',{headers:{Authorization:'Bearer '+token},cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to load marketing settings.');
   setItems(providers.map(p=>d.integrations?.find((x:Integration)=>x.provider===p.key)||{provider:p.key,public_config:{},is_enabled:false}));
   setEvents(blankEvents().map(e=>({...e,...(d.events||[]).find((x:EventSetting)=>x.event_key===e.event_key)})));
   setTags(d.verification_tags?.length?d.verification_tags:blankTags());
  } catch(e:any){setError(e.message||'Unable to load settings.')} finally{setLoading(false)}
 },[token]);
 useEffect(()=>{load()},[load]);
 function update(provider:string,patch:Partial<Integration>){setItems(old=>old.map(x=>x.provider===provider?{...x,...patch}:x))}
 function updateConfig(provider:string,key:string,value:string){const item=items.find(x=>x.provider===provider);update(provider,{public_config:{...(item?.public_config||{}),[key]:value}})}
 function updateEvent(key:string,patch:Partial<EventSetting>){setEvents(old=>old.map(e=>e.event_key===key?{...e,...patch}:e))}
 function updateTag(index:number,patch:Partial<VerificationTag>){setTags(old=>old.map((t,i)=>i===index?{...t,...patch}:t))}
 async function save(){
  setSaving(true);setError('');setNotice('');
  try{
   const integrations=items.map(x=>({...x,is_enabled:x.provider==='meta_capi'?false:x.is_enabled}));
   const r=await fetch('/api/admin/marketing',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({integrations,events,verification_tags:tags.filter(t=>t.content.trim())})});
   const d=await r.json();if(!r.ok)throw Error(d.error||'Save failed.');
   setNotice('Marketing settings saved. Meta server-side forwarding remains paused until consent verification is implemented.');await load();
  }catch(e:any){setError(e.message||'Unable to save settings.')}finally{setSaving(false)}
 }
 const status=(item:Integration)=>item.provider==='meta_capi'?'Paused — consent proof required':!item.is_enabled?'Disabled':Object.values(item.public_config||{}).some(Boolean)?'Enabled':'Needs configuration';
 return <section className="admin-workspace" style={{display:'grid',gap:22}}>
  <div className="admin-section-heading"><div><span className="admin-section-kicker">ACQUISITION & MEASUREMENT</span><h3>Marketing & Tracking Integrations</h3><p>Manage approved tracking IDs, conversion settings and domain verification in one place.</p></div><button className="btn" type="button" onClick={load} disabled={loading}>↻ Refresh</button></div>
  {error&&<p className="checkout-error" role="alert">{error}</p>}{notice&&<p className="admin-notice" role="status">{notice}</p>}
  {loading?<p className="admin-empty">Loading marketing configuration…</p>:<>
   <div className="admin-kpi-grid" style={{gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))'}}>{providers.map(p=><article className="admin-kpi glass" key={p.key}><small>{p.name}</small><b style={{fontSize:15}}>{status(items.find(x=>x.provider===p.key)||{provider:p.key,public_config:{},is_enabled:false})}</b></article>)}</div>
   <div className="admin-section-heading"><div><h3>Platform integrations</h3><p>Tracking identifiers are public configuration; private credentials are stored separately.</p></div></div>
   <div className="admin-list">{providers.map(p=>{const item=items.find(x=>x.provider===p.key)||{provider:p.key,public_config:{},is_enabled:false};return <article className="admin-order-detail glass" key={p.key} style={{display:'grid',gap:14}}>
    <div className="admin-order-top"><div><h4>{p.name}</h4><p>{p.desc}</p></div><label className="admin-status-chip" style={{cursor:'pointer'}}><input type="checkbox" checked={p.key==='meta_capi'?false:item.is_enabled} disabled={p.key==='meta_capi'} onChange={e=>update(p.key,{is_enabled:e.target.checked})}/> {p.key==='meta_capi'?'Paused':item.is_enabled?'Enabled':'Disabled'}</label></div>
    <div className="admin-product-form">{p.fields.map(([key,label,placeholder])=><label key={key}>{label}<input value={item.public_config?.[key]||''} placeholder={placeholder} onChange={e=>updateConfig(p.key,key,e.target.value)}/></label>)}
    {p.key==='google_tag_manager'&&<p className="admin-module-note admin-form-wide">Environment can be all, production or preview. The container is loaded once; avoid duplicating the same tags inside both GTM and native integrations.</p>}
    {p.key==='google_ads'&&<p className="admin-module-note admin-form-wide">Conversion labels are configured per event below. Enhanced Conversions should only be enabled after a consent and customer-data review.</p>}
    {p.key==='meta_capi'&&<p className="admin-module-note admin-form-wide">Server-side forwarding is disabled in this release because the current consent record is stored only in the browser and cannot be verified by this endpoint. The Meta Pixel remains separately controlled by Advertising consent.</p>}
    <small className="muted-note">Last updated: {item.updated_at?new Date(item.updated_at).toLocaleString('en-IN'):'Not saved yet'}</small>
   </div></article>})}</div>
   <div className="admin-section-heading"><div><h3>E-commerce event controls</h3><p>Toggle platform delivery and set Google Ads conversion labels. Purchase must be dispatched only after confirmed order success.</p></div></div>
   <div className="admin-table-wrap"><table className="admin-data-table"><thead><tr><th>Event</th><th>GA4</th><th>Google Ads</th><th>Meta</th><th>Ads label</th><th>Value (₹)</th></tr></thead><tbody>{events.map(e=><tr key={e.event_key}><td><b>{e.event_key.replace(/_/g,' ')}</b></td><td><input type="checkbox" checked={e.ga4_enabled} onChange={x=>updateEvent(e.event_key,{ga4_enabled:x.target.checked})}/></td><td><input type="checkbox" checked={e.google_ads_enabled} onChange={x=>updateEvent(e.event_key,{google_ads_enabled:x.target.checked})}/></td><td><input type="checkbox" checked={e.meta_enabled} onChange={x=>updateEvent(e.event_key,{meta_enabled:x.target.checked})}/></td><td><input aria-label={e.event_key+' conversion label'} value={e.google_ads_conversion_label||''} onChange={x=>updateEvent(e.event_key,{google_ads_conversion_label:x.target.value})}/></td><td><input aria-label={e.event_key+' conversion value'} type="number" min="0" step=".01" value={e.conversion_value??''} onChange={x=>updateEvent(e.event_key,{conversion_value:x.target.value===''?null:Number(x.target.value)})}/></td></tr>)}</tbody></table></div>
   <div className="admin-section-heading"><div><h3>Website verification meta tags</h3><p>Only validated meta name/content pairs are rendered. HTML and JavaScript are never accepted.</p></div></div>
   <div className="admin-list">{tags.map((t,i)=><article className="admin-product-row glass" key={t.id||t.provider+'-'+t.meta_name} style={{gridTemplateColumns:'minmax(130px, .6fr) minmax(180px,1fr) minmax(180px,1fr) auto'}}><label>Provider<select value={t.provider} onChange={e=>updateTag(i,{provider:e.target.value})}><option value="google">Google</option><option value="bing">Bing</option><option value="pinterest">Pinterest</option><option value="facebook">Facebook / Meta</option><option value="other">Other</option></select></label><label>Meta name<input value={t.meta_name} onChange={e=>updateTag(i,{meta_name:e.target.value})}/></label><label>Content<input value={t.content} onChange={e=>updateTag(i,{content:e.target.value})} placeholder="Verification code"/></label><label className="admin-checks"><input type="checkbox" checked={t.is_enabled} onChange={e=>updateTag(i,{is_enabled:e.target.checked})}/> Enabled</label></article>)}
   <button className="btn" type="button" onClick={()=>setTags(old=>[...old,{provider:'other',meta_name:'',content:'',environment:'all',is_enabled:true}])}>＋ Add verification tag</button></div>
   <div className="admin-module-note"><b>Privacy and implementation notes</b>Non-essential analytics and advertising tags are gated by the storefront consent manager. Review every Google Tag Manager tag for consent checks before publishing a container. Meta Conversions API is paused until per-order advertising consent is recorded and verified server-side.</div>
   <div className="admin-row-actions"><button className="btn gold" type="button" onClick={save} disabled={saving}>{saving?'Saving…':'Save all marketing settings'}</button></div>
  </>}
 </section>;
}
