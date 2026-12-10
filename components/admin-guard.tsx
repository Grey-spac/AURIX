'use client';
import {useEffect,useState,ReactNode} from 'react';
import {supabase} from '@/lib/supabase';
export function AdminGuard({children}:{children:ReactNode}) {
 const [status,setStatus]=useState('checking');
 useEffect(()=>{(async()=>{const {data}=await supabase?.auth.getSession()||{data:{session:null}};const user=data.session?.user;if(!user){location.href='/admin/login';return;}if(user.app_metadata?.role!=='admin'){setStatus('denied');return;}setStatus('allowed');})();},[]);
 if(status==='checking')return <div className="glass content-panel">Verifying administrator access…</div>;
 if(status==='denied')return <div className="glass content-panel"><h2>Access denied</h2><p>This account does not have administrator permission.</p><button className="btn" onClick={()=>supabase?.auth.signOut().then(()=>location.href='/admin/login')}>Sign out</button></div>;
 return <>{children}</>;
}