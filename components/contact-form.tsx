'use client';
import {useState} from 'react';
import Link from 'next/link';

export function ContactForm(){
 const [name,setName]=useState('');
 const [email,setEmail]=useState('');
 const [phone,setPhone]=useState('');
 const [topic,setTopic]=useState('General enquiry');
 const [message,setMessage]=useState('');
 const [privacyNoticeAcknowledged,setPrivacyAccepted]=useState(false);
 const [website,setWebsite]=useState('');
 const [busy,setBusy]=useState(false);
 const [status,setStatus]=useState('');

 async function submit(e:React.FormEvent){
  e.preventDefault();
  if(busy)return;
  setBusy(true);setStatus('');
  try{
   const response=await fetch('/api/contact',{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    credentials:'same-origin',
    body:JSON.stringify({name,email,phone,topic,message,privacyNoticeAcknowledged,website})
   });
   const payload=await response.json().catch(()=>({}));
   if(!response.ok)throw new Error(payload.error||'Your message could not be submitted. Please try again.');
   setStatus('Thank you. Your enquiry has been received. Our team will review it.');
   setName('');setEmail('');setPhone('');setTopic('General enquiry');setMessage('');setPrivacyAccepted(false);
  }catch(error:any){
   setStatus(error.message||'Your message could not be submitted. Please try again.');
  }finally{setBusy(false);}
 }

 return <form className="contact-form glass" onSubmit={submit}>
  <div className="contact-form-heading"><span className="eyebrow">✦ SEND A MESSAGE</span><h2>How can we <em>help?</em></h2><p>Send your enquiry securely through this form. Please do not include passwords, OTPs or payment credentials.</p></div>
  <div className="contact-form-grid">
   <label>Full name *<input required minLength={2} maxLength={100} autoComplete="name" value={name} onChange={e=>setName(e.target.value)} placeholder="Your name"/></label>
   <label>Email address *<input required type="email" maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
   <label>Phone number (optional)<input type="tel" maxLength={30} autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+91 98765 43210"/></label>
   <label>Reason for contacting *<select required value={topic} onChange={e=>setTopic(e.target.value)}><option>General enquiry</option><option>Product information</option><option>Order status</option><option>Shipping and delivery</option><option>Returns and refunds</option><option>Payment support</option><option>Feedback</option></select></label>
   <label className="contact-form-wide">Your message *<textarea required minLength={10} maxLength={3000} rows={5} value={message} onChange={e=>setMessage(e.target.value)} placeholder="Tell us how we can help…"/></label>
   <div aria-hidden="true" style={{position:'absolute',left:'-10000px',width:1,height:1,overflow:'hidden'}}><label>Leave this field empty<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div>
   <label className="contact-form-wide auth-privacy-ack"><input type="checkbox" required checked={privacyNoticeAcknowledged} onChange={e=>setPrivacyAccepted(e.target.checked)}/><span>I have read the <Link href="/privacy-policy" target="_blank">Privacy Notice</Link>. I understand AURIX will use the details I submit to respond to this enquiry. This is not marketing consent.</span></label>
  </div>
  <button className="btn gold" type="submit" disabled={busy}>{busy?'Sending…':'Send enquiry →'}</button>
  {status&&<p className="contact-form-status" role="status" aria-live="polite">{status}</p>}
 </form>;
}
