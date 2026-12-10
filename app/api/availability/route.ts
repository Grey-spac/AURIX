import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
export async function POST(req:Request){try{
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SECRET_KEY,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key||!pub)return NextResponse.json({error:'Availability notifications are not configured yet.'},{status:503});
 const body=await req.json(),productId=String(body.product_id||''),email=String(body.email||'').trim().toLowerCase();
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||!productId)return NextResponse.json({error:'Enter a valid email address.'},{status:400});
 const db=createClient(url,key,{auth:{persistSession:false}});
 const {data:product,error:pe}=await db.from('products').select('id,availability_status,stock_quantity,status').eq('id',productId).maybeSingle();
 if(pe)throw pe;if(!product||product.status!=='active')return NextResponse.json({error:'This product is not currently listed.'},{status:404});
 if(product.availability_status==='available'&&product.stock_quantity>0)return NextResponse.json({error:'This product is already available. Please refresh the page.'},{status:409});
 let userId=null;const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');if(token){const auth=createClient(url,pub,{auth:{persistSession:false}});const {data}=await auth.auth.getUser(token);if(data.user){userId=data.user.id;if(data.user.email){} }}
 const {error}=await db.from('product_availability_subscriptions').upsert({product_id:productId,email,user_id:userId,is_notified:false},{onConflict:'product_id,email'});
 if(error)throw error;return NextResponse.json({ok:true,message:'You are on the notify list for this product.'},{status:201});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to save notification request.'},{status:400})}}
