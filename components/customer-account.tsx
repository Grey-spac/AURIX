'use client';
import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import styles from './customer-account.module.css';

const interestOptions=['Fashion','Electronics','Home & Living','Kitchen','Beauty & Care','Fitness','Books','Accessories'];
const countryCodes=[['+91','India (+91)'],['+1','United States/Canada (+1)'],['+44','United Kingdom (+44)'],['+61','Australia (+61)'],['+971','UAE (+971)'],['+65','Singapore (+65)'],['+81','Japan (+81)'],['+49','Germany (+49)'],['+33','France (+33)'],['+27','South Africa (+27)']];

export function CustomerAccount() {
  const [token,setToken]=useState('');
  const [profile,setProfile]=useState({name:'',phone:'',countryCode:'+91',email:'',dateOfBirth:'',gender:'',interests:[] as string[],personalizationConsent:false,locationCity:'',locationState:'',locationCountry:''});
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [locationBusy,setLocationBusy]=useState(false);
  const [locationMessage,setLocationMessage]=useState('');
  const [profileEnhancementsAvailable,setProfileEnhancementsAvailable]=useState(true);
  const [avatarUrl,setAvatarUrl]=useState('');
  const [avatarBusy,setAvatarBusy]=useState(false);
  const [avatarMessage,setAvatarMessage]=useState('');

  useEffect(()=>{let active=true;(async()=>{
    const {data}=await supabase?.auth.getSession()||{data:{session:null}};
    if(!data.session){location.href='/login?next=/account';return;}
    if(!active)return;setToken(data.session.access_token);
    const response=await fetch('/api/account',{headers:{Authorization:'Bearer '+data.session.access_token},cache:'no-store'});
    const payload=await response.json();if(!active)return;
    if(!response.ok){setMessage(payload.error||'Unable to load your profile.');return;}
    setProfileEnhancementsAvailable(payload.profileEnhancementsAvailable===true);
    setAvatarUrl(payload.profile?.avatar_url||'');
    const rawPhone=String(payload.profile?.phone||payload.customer?.phone||'');
    const match=rawPhone.match(/^(\+\d{1,4})\s*(.*)$/);
    setProfile({
      name:payload.profile?.full_name||payload.customer?.full_name||'',phone:match?match[2]:rawPhone,countryCode:match?match[1]:'+91',
      email:payload.email||'',dateOfBirth:payload.profile?.date_of_birth||'',gender:['female','male','transgender','other'].includes(payload.profile?.gender)?payload.profile.gender:(payload.profile?.gender?'other':''),
      interests:Array.isArray(payload.profile?.interests)?payload.profile.interests:[],
      personalizationConsent:payload.profile?.personalization_consent===true,
      locationCity:payload.profile?.location_city||'',locationState:payload.profile?.location_state||'',locationCountry:payload.profile?.location_country||''
    });
  })();return()=>{active=false}},[]);

  async function save(event:FormEvent){
    event.preventDefault();setBusy(true);setMessage('');
    try{
      const phone=(profile.countryCode+' '+profile.phone.replace(/[^0-9]/g,'')).trim();
      const response=await fetch('/api/account',{method:'PUT',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({
        name:profile.name,phone,countryCode:profile.countryCode,dateOfBirth:profile.dateOfBirth||null,gender:profile.gender||null,
        interests:profile.interests,personalizationConsent:profile.personalizationConsent
      })});
      const payload=await response.json();if(!response.ok)throw new Error(payload.error||'Unable to save profile.');
      setMessage('Your profile has been saved.');
    }catch(error:any){setMessage(error.message||'Unable to save profile.');}finally{setBusy(false);}
  }

  async function uploadAvatar(file?:File){
    if(!file)return;
    if(!file.type.startsWith('image/')){setAvatarMessage('Please choose an image file.');return;}
    if(file.size>10*1024*1024){setAvatarMessage('Choose an image smaller than 10 MB.');return;}
    setAvatarBusy(true);setAvatarMessage('Optimizing image…');
    try{
      const source=URL.createObjectURL(file);
      const image=await new Promise<HTMLImageElement>((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=source});
      let width=image.naturalWidth,height=image.naturalHeight;
      const canvas=document.createElement('canvas');let blob:Blob|null=null;
      for(let attempt=0;attempt<12;attempt++){
        const scale=Math.min(1,1200/Math.max(width,height));canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
        const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Image optimization is not supported in this browser.');
        ctx.drawImage(image,0,0,canvas.width,canvas.height);
        for(const quality of [.82,.72,.62,.52,.42,.32]){
          blob=await new Promise<Blob|null>(resolve=>canvas.toBlob(resolve,'image/webp',quality));
          if(blob&&blob.size<=100*1024)break;
        }
        if(blob&&blob.size<=100*1024)break;
        width=Math.round(width*.82);height=Math.round(height*.82);
      }
      URL.revokeObjectURL(source);
      if(!blob||blob.size>100*1024)throw new Error('This image could not be compressed below 100 KB. Please choose another image.');
      const {data}=await supabase?.auth.getSession()||{data:{session:null}};if(!data.session)throw new Error('Please sign in again.');
      const path=data.session.user.id+'/avatar.webp';
      const {error:uploadError}=await supabase!.storage.from('profile-avatars').upload(path,blob,{upsert:true,contentType:'image/webp',cacheControl:'3600'});
      if(uploadError)throw uploadError;
      const {data:publicData}=supabase!.storage.from('profile-avatars').getPublicUrl(path);
      const url=publicData.publicUrl+'?v='+Date.now();
      const {error:updateError}=await supabase!.from('profiles').update({avatar_url:url,updated_at:new Date().toISOString()}).eq('id',data.session.user.id);
      if(updateError)throw updateError;
      setAvatarUrl(url);setAvatarMessage('Profile photo updated. Optimized to '+Math.ceil(blob.size/1024)+' KB.');
    }catch(error:any){setAvatarMessage(error.message||'Unable to upload profile photo.');}
    finally{setAvatarBusy(false);}
  }

  async function removeLocation(){try{const response=await fetch('/api/account/location',{method:'DELETE',headers:{Authorization:'Bearer '+token}});const payload=await response.json();if(!response.ok)throw new Error(payload.error||'Unable to remove location.');setLocationMessage('Saved location removed.');}catch(error:any){setLocationMessage(error.message||'Unable to remove location.');}}

  async function shareLocation(){
    if(!navigator.geolocation){setLocationMessage('Location is not supported by this browser.');return;}
    setLocationBusy(true);setLocationMessage('Waiting for your permission…');
    navigator.geolocation.getCurrentPosition(async position=>{
      try{
        const response=await fetch('/api/account/location',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({latitude:position.coords.latitude,longitude:position.coords.longitude,accuracy_m:position.coords.accuracy})});
        const payload=await response.json();if(!response.ok)throw new Error(payload.error||'Unable to save location.');
        setLocationMessage('Approximate location saved. You can remove it from your profile settings.');
      }catch(error:any){setLocationMessage(error.message||'Unable to save location.');}
      finally{setLocationBusy(false);}
    },error=>{setLocationBusy(false);setLocationMessage(error.code===1?'Location permission was not granted. You can still use AURIX without sharing it.':'Could not determine your location. Please try again.');},{enableHighAccuracy:false,timeout:12000,maximumAge:300000});
  }

  async function logout(){await supabase?.auth.signOut();location.href='/login';}
  const toggleInterest=(value:string)=>setProfile(old=>({...old,interests:old.interests.includes(value)?old.interests.filter(x=>x!==value):[...old.interests,value]}));

  return <div className={`content-panel glass customer-profile-panel ${styles.accountShell}`}>
    <div className="account-heading"><div><span className="eyebrow">✦ CUSTOMER SPACE</span><h2>My account</h2><p>Keep your contact details and optional shopping preferences up to date.</p></div></div>
    <div className={styles.avatarEditor}><div className={styles.avatarPreview}>{avatarUrl?<img src={avatarUrl} alt="Profile photo"/>:<span>{profile.name.trim().charAt(0).toUpperCase()||'A'}</span>}</div><div><b>Profile photo</b><p>Upload JPG, PNG or WebP. Images are automatically optimized to 100 KB or less.</p><label className="btn" htmlFor="aurix-profile-avatar">{avatarBusy?'Optimizing…':'Upload photo'}</label><input id="aurix-profile-avatar" type="file" accept="image/*" disabled={avatarBusy} onChange={e=>{void uploadAvatar(e.target.files?.[0]);e.currentTarget.value=''}} style={{position:'absolute',width:1,height:1,opacity:0,pointerEvents:'none'}}/>{avatarMessage&&<small role="status">{avatarMessage}</small>}</div></div>
    <form className={`checkout-form-grid ${styles.profileForm}`} onSubmit={save}>
      <label>Full name *<input required minLength={2} maxLength={100} value={profile.name} onChange={e=>setProfile({...profile,name:e.target.value})}/></label>
      <label>Email address<input type="email" value={profile.email} disabled/></label>
      <label>Country code and phone number *<div className={styles.phoneRow}><select aria-label="Country calling code" value={profile.countryCode} onChange={e=>setProfile({...profile,countryCode:e.target.value})}>{countryCodes.map(([code,label])=><option key={code} value={code}>{label}</option>)}</select><input required inputMode="tel" minLength={6} maxLength={16} value={profile.phone} onChange={e=>setProfile({...profile,phone:e.target.value.replace(/[^0-9\s()-]/g,'')})} placeholder="9876543210"/></div></label>
      {profileEnhancementsAvailable&&<><label>Date of birth (optional)<input type="date" max={new Date().toISOString().slice(0,10)} value={profile.dateOfBirth} onChange={e=>setProfile({...profile,dateOfBirth:e.target.value})}/><small>Used only for account preferences where permitted; never printed on invoices.</small></label>
      <label>Gender (optional)<select value={profile.gender} onChange={e=>setProfile({...profile,gender:e.target.value})}><option value="">Prefer not to say</option><option value="female">Female</option><option value="male">Male</option><option value="transgender">Transgender</option><option value="other">Other</option></select></label>
      <fieldset className={styles.interestsField}><legend>Shopping interests (optional)</legend><p>Choose categories you would like to hear about.</p><div>{interestOptions.map(item=><label key={item}><input type="checkbox" checked={profile.interests.includes(item)} onChange={()=>toggleInterest(item)}/>{item}</label>)}</div><label className={styles.consentLine}><input type="checkbox" checked={profile.personalizationConsent} onChange={e=>setProfile({...profile,personalizationConsent:e.target.checked})}/>I agree to use these preferences to personalize relevant AURIX offers. I can change this anytime.</label></fieldset></>}
      {profileEnhancementsAvailable&&<section className={styles.locationCard}><div><b>Location (optional)</b><p>{[profile.locationCity,profile.locationState,profile.locationCountry].filter(Boolean).join(', ')||'Share an approximate location to help show relevant delivery and regional offers.'}</p><small>Your browser will ask permission. You can decline and continue shopping.</small></div><div className={styles.locationActions}><button type="button" className="btn" onClick={shareLocation} disabled={locationBusy||!token}>{locationBusy?'Checking…':'Use my current location'}</button><button type="button" className="btn" onClick={removeLocation} disabled={!token}>Remove saved location</button></div>{locationMessage&&<small role="status">{locationMessage}</small>}</section>}
      {!profileEnhancementsAvailable&&<p className={styles.profileMigrationNote}>Optional preferences and location sharing will become available after a secure database update. Your name, phone number and saved delivery addresses remain available.</p>}
      <div className="wide"><button className="btn gold" disabled={busy||!token}>{busy?'Saving…':'Save profile →'}</button></div>
    </form>
    {message&&<p role="status" className="account-feedback">{message}</p>}
    <Link className="account-orders-link" href="/account/orders"><span><b>My orders & invoices</b><small>View order status, purchase details and download PDF invoices.</small></span><strong>View all orders →</strong></Link>
  </div>;
}
