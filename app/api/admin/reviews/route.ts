import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
async function admin(req:Request){const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;if(!token||!url||!pub||!key)throw new Error('Administrator sign-in required.');const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});const {data,error}=await auth.auth.getUser(token);if(error||!data.user||data.user.app_metadata?.role!=='admin')throw new Error('Administrator permission required.');return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});}
export async function GET(req:Request){
 try{
  const db=await admin(req);
  const [list,total,pending,approved,rejected,ratings]=await Promise.all([
   db.from('product_reviews').select('id,product_id,user_id,rating,title,body,status,created_at,products(name,slug)').order('created_at',{ascending:false}).limit(500),
   db.from('product_reviews').select('id',{count:'exact',head:true}),
   db.from('product_reviews').select('id',{count:'exact',head:true}).eq('status','pending'),
   db.from('product_reviews').select('id',{count:'exact',head:true}).eq('status','approved'),
   db.from('product_reviews').select('id',{count:'exact',head:true}).eq('status','rejected'),
   db.from('product_reviews').select('rating').eq('status','approved').limit(10000)
  ]);
  const error=[list,total,pending,approved,rejected,ratings].find(x=>x.error)?.error;
  if(error){
   if(error.code==='42P01'||error.code==='PGRST205')return NextResponse.json({reviews:[],available:false,message:'Review moderation becomes available after the database update.'});
   throw error;
  }
  const ratingRows=ratings.data||[];
  const average=ratingRows.length?ratingRows.reduce((sum:number,row:any)=>sum+Number(row.rating||0),0)/ratingRows.length:0;
  return NextResponse.json({reviews:list.data||[],available:true,analytics:{total:total.count||0,pending:pending.count||0,approved:approved.count||0,rejected:rejected.count||0,average:Math.round(average*100)/100,rated:ratingRows.length}},{headers:{'Cache-Control':'private, no-store'}});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to load reviews.'},{status:403});}
}
export async function PATCH(req:Request){try{const db=await admin(req),body=await req.json();if(!body.id||!['approved','rejected','pending'].includes(body.status))return NextResponse.json({error:'Invalid review update.'},{status:400});const {data,error}=await db.from('product_reviews').update({status:body.status,updated_at:new Date().toISOString()}).eq('id',body.id).select('id,status').single();if(error)throw error;return NextResponse.json({review:data});}catch(e:any){return NextResponse.json({error:e.message||'Unable to update review.'},{status:400});}}
