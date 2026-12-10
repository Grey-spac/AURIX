'use client';
import {useEffect,useState} from 'react';
import {useRouter} from 'next/navigation';
import {supabase} from '@/lib/supabase';

export default function CallbackPage(){
 const router=useRouter();
 const [message,setMessage]=useState('Confirming your secure AURIX email link…');
 useEffect(()=>{
  let active=true;
  (async()=>{
   if(!supabase){setMessage('Authentication is not configured. Please contact the store team.');return;}
   const url=new URL(window.location.href);
   const params=url.searchParams;
   const hash=new URLSearchParams(url.hash.replace(/^#/,''));
   const type=params.get('type')||hash.get('type');
   const errorCode=params.get('error_code')||hash.get('error_code');
   const errorDescription=params.get('error_description')||hash.get('error_description');
   if(errorCode){
    if(active)setMessage(errorCode==='otp_expired'?'This email link has expired or has already been used. Return to sign in and request a fresh confirmation or password-reset email.':'Email verification could not be completed: '+(errorDescription?decodeURIComponent(errorDescription.replace(/\\+/g,' ')):errorCode));
    return;
   }
   const code=params.get('code');
   if(code){
    const {error}=await supabase.auth.exchangeCodeForSession(code);
    if(error){if(active)setMessage('This confirmation link is invalid or expired. Request a fresh email link and open the newest message.');return;}
   }
   const {data,error}=await supabase.auth.getSession();
   if(error){if(active)setMessage('We could not verify this email link. Please request a fresh link.');return;}
   if(!data.session){if(active)setMessage('No verified session was found. Please return to sign in and request a new confirmation email.');return;}
   if(active){setMessage(type==='recovery'?'Email verified. Redirecting to password reset…':'Email verified. Redirecting to your AURIX account…');router.replace(type==='recovery'?'/reset-password':'/account');}
  })().catch(()=>{if(active)setMessage('Something went wrong while confirming your email. Please request a fresh link and try again.');});
  return()=>{active=false;};
 },[router]);
 return <main className="callback-screen"><section className="glass callback-card"><span className="eyebrow">✦ AURIX SECURE ACCOUNT</span><h1>One moment…</h1><p>{message}</p><a href="/login">Back to sign in</a></section></main>;
}
