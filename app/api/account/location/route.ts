import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function POST(req:Request){
 try{
  const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
  if(!token)throw new Error('Please sign in to share your location.');
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!pub||!key)throw new Error('Server configuration is incomplete.');
  const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user)throw new Error('Your session has expired.');
  const body=await req.json(),latitude=Number(body.latitude),longitude=Number(body.longitude),accuracy=Number(body.accuracy_m||0);
  if(!Number.isFinite(latitude)||latitude < -90||latitude > 90||!Number.isFinite(longitude)||longitude < -180||longitude > 180) return NextResponse.json({error:'Invalid location coordinates.'},{status:400});
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error:saveError}=await db.from('customer_location_shares').upsert({user_id:data.user.id,latitude:Number(latitude.toFixed(2)),longitude:Number(longitude.toFixed(2)),accuracy_m:Math.max(1500,Number.isFinite(accuracy)&&accuracy>0?Math.round(accuracy):0),consent_source:'Customer tapped Use my current location',updated_at:new Date().toISOString()},{onConflict:'user_id'});
  if(saveError)throw saveError;
  return NextResponse.json({ok:true});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to save shared location.'},{status:400})}
}

export async function DELETE(req:Request){
 try{
  const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
  if(!token)throw new Error('Please sign in to manage your location.');
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;
  if(!url||!pub||!key)throw new Error('Server configuration is incomplete.');
  const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
  const {data,error}=await auth.auth.getUser(token);
  if(error||!data.user)throw new Error('Your session has expired.');
  const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
  const {error:removeError}=await db.from('customer_location_shares').delete().eq('user_id',data.user.id);
  if(removeError)throw removeError;
  return NextResponse.json({ok:true});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to remove shared location.'},{status:400})}
}
