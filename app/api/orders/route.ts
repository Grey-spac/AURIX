import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function POST(req:Request){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');if(!token||!pub)return NextResponse.json({error:'Sign in to place an order.'},{status:401});
  if(!url||!key)return NextResponse.json({error:'Live order placement is not enabled yet. Add the server-only SUPABASE_SECRET_KEY and apply all Supabase migrations first.'},{status:503});
  const verifier=createClient(url,pub,{auth:{autoRefreshToken:false,persistSession:false}});const {data:authData,error:authError}=await verifier.auth.getUser(token);if(authError||!authData.user)return NextResponse.json({error:'Your session has expired. Please sign in again.'},{status:401});const body=await req.json(),c=body?.customer||{},a=body?.address||{},raw=Array.isArray(body?.items)?body.items:[];
  if(!c.name||!c.email||!c.phone||!a.line1||!a.city||!a.state||!/^\d{6}$/.test(String(a.postal_code||''))||raw.length<1||raw.length>30)return NextResponse.json({error:'Please provide valid customer, delivery and cart details.'},{status:400});
  const items=raw.map((x:any)=>({slug:String(x.slug||''),quantity:Number(x.quantity),variant_id:x.variant_id?String(x.variant_id):null}));
  if(items.some((x:any)=>!x.slug||!Number.isInteger(x.quantity)||x.quantity<1||x.quantity>20))return NextResponse.json({error:'One or more cart quantities are invalid.'},{status:400});
  const supabase=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  const requestedSlugs=[...new Set(items.map((item:any)=>item.slug))];
  const {data:catalogProducts,error:catalogError}=await supabase.from('products').select('slug,status,is_visible,archived_at,availability_status').in('slug',requestedSlugs);
  if(catalogError)throw catalogError;
  const availableBySlug=new Map((catalogProducts||[]).map((product:any)=>[product.slug,product]));
  for(const item of items){const product:any=availableBySlug.get(item.slug);if(!product||product.status!=='active'||product.is_visible!==true||product.archived_at||['out_of_stock','coming_soon'].includes(String(product.availability_status||'')))return NextResponse.json({error:'One or more products are no longer available. Please refresh your cart.'},{status:409});}
  const {data,error}=await supabase.rpc('create_store_order',{p_customer:{name:String(c.name).trim(),email:String(authData.user.email||'').trim().toLowerCase(),phone:String(c.phone).trim()},p_address:{line1:String(a.line1).trim(),line2:String(a.line2||'').trim(),city:String(a.city).trim(),state:String(a.state).trim(),postal_code:String(a.postal_code),country:String(a.country||'India')},p_notes:String(body.notes||'').slice(0,1000),p_items:items,p_coupon_code:String(body.coupon_code||'').trim().toUpperCase()||null,p_auth_user_id:authData.user.id});
  if(error)throw error;
  return NextResponse.json(data,{status:201});
 }catch(e:any){return NextResponse.json({error:e?.message||'Unable to create order.'},{status:400});}
}
