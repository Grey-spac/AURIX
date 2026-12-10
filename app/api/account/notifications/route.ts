import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
const privateHeaders={'Cache-Control':'private, no-store, max-age=0'};
const privateJson=(body:any,init:any={})=>NextResponse.json(body,{...init,headers:{...privateHeaders,...init.headers}});

async function clients(req:Request){
 const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;
 if(!token||!url||!pub||!key)throw new Error('Sign in to view notifications.');
 const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user)throw new Error('Your session has expired.');
 return {user:data.user,db:createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}})};
}
export async function GET(req:Request){
 try{
  const {user,db}=await clients(req);
  const [rows,count]=await Promise.all([
   db.from('customer_notifications').select('id,type,title,message,href,data,read_at,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(30),
   db.from('customer_notifications').select('id',{count:'exact',head:true}).eq('user_id',user.id).is('read_at',null)
  ]);
  if(rows.error)throw rows.error;if(count.error)throw count.error;
  return privateJson({notifications:rows.data||[],unreadCount:count.count||0});
 }catch(e:any){return privateJson({error:e.message||'Unable to load notifications.'},{status:401});}
}
export async function PATCH(req:Request){
 try{
  const {user,db}=await clients(req),body=await req.json();
  let query=db.from('customer_notifications').update({read_at:new Date().toISOString()}).eq('user_id',user.id).is('read_at',null);
  if(body.markAll!==true){
   if(typeof body.id!=='string')return privateJson({error:'Notification ID is required.'},{status:400});
   query=query.eq('id',body.id);
  }
  const {error}=await query;if(error)throw error;
  return privateJson({updated:true});
 }catch(e:any){return privateJson({error:e.message||'Unable to update notification.'},{status:400});}
}
