'use client';
import {useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';

type AuthMode='login'|'register'|'admin'|'forgot'|'reset';
const AURIX_CALLBACK_URL='https://aurix-space.vercel.app/callback';
export function AuthForm({mode='login'}:{mode?:AuthMode}){
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[showPassword,setShowPassword]=useState(false),[name,setName]=useState(''),[username,setUsername]=useState(''),[phone,setPhone]=useState(''),[address,setAddress]=useState(''),[city,setCity]=useState(''),[state,setState]=useState(''),[postalCode,setPostalCode]=useState(''),[phoneCode,setPhoneCode]=useState('+91'),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[privacyNoticeAccepted,setPrivacyNoticeAccepted]=useState(false),[adultDeclarationAccepted,setAdultDeclarationAccepted]=useState(false);
 async function submit(e:React.FormEvent){
  e.preventDefault();setMessage('');
  if(!supabase){setMessage('Authentication is not configured. Please check the Supabase public environment variables.');return}
  setBusy(true);
  try{
   if(mode==='register'){
    if(!adultDeclarationAccepted){setMessage('AURIX accounts are available only to people aged 18 or older.');return;}
    const redirectTo=AURIX_CALLBACK_URL;
    const {data,error}=await supabase.auth.signUp({email,password,options:{emailRedirectTo:redirectTo,data:{full_name:name,username,phone:phoneCode+' '+phone,address_line1:address,city,state,postal_code:postalCode,privacy_notice_version:'2026-12-10',privacy_notice_acknowledged_at:new Date().toISOString(),terms_version:'2026-12-10',age_eligibility_declaration:'18_plus_self_declared',age_eligibility_declared_at:new Date().toISOString()}}});
    if(error)throw error;
    setMessage(data.session?'Your AURIX account is ready. Redirecting…':'Account created. Please check your inbox and confirm your email to activate your account.');
    if(data.session){const next=new URLSearchParams(window.location.search).get('next');const safe=next&&next.startsWith('/')&&!next.startsWith('//')?next:'/account';location.href=safe;}
    return;
   }
   if(mode==='forgot'){
    const {error}=await supabase.auth.resetPasswordForEmail(email,{redirectTo:AURIX_CALLBACK_URL+'?type=recovery'});
    if(error)throw error;setMessage('Password reset email sent. Check your inbox and follow the secure link.');return;
   }
   if(mode==='reset'){
    const {error}=await supabase.auth.updateUser({password});if(error)throw error;
    setMessage('Password updated. You can now sign in.');setPassword('');return;
   }
   const loginEmail=mode==='admin'&&email.trim().toLowerCase()==='grey'?'rishabhgoko@gmail.com':email.trim();
   const {data,error}=await supabase.auth.signInWithPassword({email:loginEmail,password});
   if(error)throw error;
   if(mode==='admin'&&data.user.app_metadata?.role!=='admin'){await supabase.auth.signOut();throw new Error('This account is not authorised for the admin dashboard.')}
   const next=new URLSearchParams(window.location.search).get('next');const safe=next&&next.startsWith('/')&&!next.startsWith('//')?next:null;
   location.href=mode==='admin'?'/admin':(safe||'/account');
  }catch(err:any){setMessage(err.message||'Unable to continue.')}
  finally{setBusy(false)}
 }
 const nextParam=typeof window!=='undefined'?new URLSearchParams(window.location.search).get('next'):null;
 const nextQuery=nextParam&&nextParam.startsWith('/')&&!nextParam.startsWith('//')?'?next='+encodeURIComponent(nextParam):'';
 const register=mode==='register',forgot=mode==='forgot',reset=mode==='reset';
 return <form className="action-area auth-glass-form" onSubmit={submit}>
  {register&&<div className="auth-form-grid">
   <label>Full name<input required value={name} onChange={e=>setName(e.target.value)} autoComplete="name" placeholder="Your full name"/></label>
   <label>Username<input required minLength={3} maxLength={24} pattern="[A-Za-z0-9_]+" value={username} onChange={e=>setUsername(e.target.value)} autoComplete="username" placeholder="Choose a username"/></label>
   <label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" placeholder="you@example.com"/></label>
   <label>Phone number<div className="phone-field"><select aria-label="Country calling code" value={phoneCode} onChange={e=>setPhoneCode(e.target.value)}>{[['+91','India (+91)'],['+1','USA / Canada (+1)'],['+44','United Kingdom (+44)'],['+971','UAE (+971)'],['+61','Australia (+61)'],['+65','Singapore (+65)'],['+880','Bangladesh (+880)'],['+977','Nepal (+977)'],['+94','Sri Lanka (+94)'],['+92','Pakistan (+92)'],['+81','Japan (+81)'],['+49','Germany (+49)'],['+33','France (+33)']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select><input type="tel" required value={phone} onChange={e=>setPhone(e.target.value.replace(/\D/g,'').slice(0,12))} autoComplete="tel-national" placeholder="98765 43210"/></div></label>
   <label className="auth-wide">Delivery address<input required value={address} onChange={e=>setAddress(e.target.value)} autoComplete="street-address" placeholder="House / street / area"/></label>
   <label>City / District<input required value={city} onChange={e=>setCity(e.target.value)} autoComplete="address-level2" placeholder="City"/></label>
   <label>State<select required value={state} onChange={e=>setState(e.target.value)}><option value="">Select state / UT</option>{['Andhra Pradesh','Arunachal Pradesh','Assam','Bihar','Chhattisgarh','Goa','Gujarat','Haryana','Himachal Pradesh','Jharkhand','Karnataka','Kerala','Madhya Pradesh','Maharashtra','Manipur','Meghalaya','Mizoram','Nagaland','Odisha','Punjab','Rajasthan','Sikkim','Tamil Nadu','Telangana','Tripura','Uttar Pradesh','Uttarakhand','West Bengal','Delhi','Jammu and Kashmir','Ladakh','Puducherry','Chandigarh'].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
   <label className="auth-wide">PIN code<input required inputMode="numeric" maxLength={6} pattern="[0-9]{6}" value={postalCode} onChange={e=>setPostalCode(e.target.value.replace(/\D/g,'').slice(0,6))} autoComplete="postal-code" placeholder="6-digit PIN code"/></label>
   <label className="auth-wide auth-privacy-ack"><input type="checkbox" required checked={privacyNoticeAccepted} onChange={e=>setPrivacyNoticeAccepted(e.target.checked)}/><span>I have read the <Link href="/privacy-policy" target="_blank">Privacy Notice</Link> and <Link href="/terms-and-conditions" target="_blank">Terms &amp; Conditions</Link>. I understand how AURIX uses the details needed to create my account and manage my orders.</span></label>
   <label className="auth-wide auth-privacy-ack"><input type="checkbox" required checked={adultDeclarationAccepted} onChange={e=>setAdultDeclarationAccepted(e.target.checked)}/><span>I confirm that I am 18 years of age or older. AURIX accounts are for adults only. I understand this is a self-declaration and is not independent identity-verified age assurance.</span></label>
  </div>}
  {!reset&&!forgot&&!register&&<label>{mode==='admin'?'Email address or admin username':'Email address'}<input type={mode==='admin'?'text':'email'} required value={email} onChange={e=>setEmail(e.target.value)} autoComplete={mode==='admin'?'username':'email'} placeholder={mode==='admin'?'Email or Grey':'you@example.com'}/></label>}
  {!forgot&&<label>{reset?'New password':'Password'}<div className="password-field"><input type={showPassword?'text':'password'} required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} autoComplete={register||reset?'new-password':'current-password'} placeholder={reset?'Create a new password':'Enter your password'}/><button type="button" className="password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?'Hide password':'Show password'}>{showPassword?'Hide':'Show'}</button></div></label>}
  <button className="btn gold" disabled={busy}>{busy?'Please wait…':register?'Create account →':forgot?'Send reset link →':reset?'Update password →':mode==='admin'?'Admin sign in →':'Sign in →'}</button>
  {message&&<p role="status" className="auth-message">{message}</p>}
  {mode!=='admin'&&<div className="auth-links">{mode==='login'?<><Link href={'/register'+nextQuery}>Create an account</Link><Link href="/forgot-password">Forgot password?</Link></>:register?<Link href={'/login'+nextQuery}>Already registered? Sign in</Link>:forgot?<Link href="/login">Back to sign in</Link>:reset?<Link href="/login">Continue to sign in</Link>:null}</div>}
 </form>
}
