import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';

async function admin(req:Request){
 const token=(req.headers.get('authorization')||'').replace(/^Bearer\s+/i,'');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;
 if(!token||!url||!pub||!key)throw new Error('Administrator sign-in required.');
 const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user||data.user.app_metadata?.role!=='admin')throw new Error('Administrator permission required.');
 return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}
export async function GET(req:Request){
 try{
  const db=await admin(req);
  const {searchParams}=new URL(req.url);
  const bin=searchParams.get('bin')==='orders';
  if(bin){
   const {data,error}=await db.from('orders').select('*').not('archived_at','is',null).order('archived_at',{ascending:false}).limit(500);
   if(error)throw error;
   return NextResponse.json({orders:data||[]});
  }
  const [recent,authUsers,productRows,pendingPayments,outOfStock]=await Promise.all([
   db.from('orders').select('*').is('archived_at',null).order('created_at',{ascending:false}).limit(50),
   db.auth.admin.listUsers({page:1,perPage:1000}),
   db.from('products').select('id,name,price,compare_at_price,stock_quantity,low_stock_threshold,status,availability_status').order('created_at',{ascending:false}),
   db.from('orders').select('id',{count:'exact',head:true}).eq('payment_status','pending'),
   db.from('products').select('id',{count:'exact',head:true}).or('stock_quantity.lte.0,availability_status.eq.out_of_stock'),
  ]);
  for(const result of [recent,authUsers,productRows,pendingPayments,outOfStock])if(result.error)throw result.error;
  const allOrders:any[]=[];let from=0;
  while(true){
   const page=await db.from('orders').select('id,status,payment_status,grand_total,created_at').is('archived_at',null).order('created_at',{ascending:false}).range(from,from+999);
   if(page.error)throw page.error;
   allOrders.push(...(page.data||[]));if((page.data||[]).length<1000)break;from+=1000;
  }
  const ids=(recent.data||[]).map((o:any)=>o.id);
  const items=ids.length?await db.from('order_items').select('*').in('order_id',ids):{data:[],error:null};
  if(items.error)throw items.error;
  const recentWithItems=(recent.data||[]).map((o:any)=>{
   const address=typeof o.shipping_address==='string'?(()=>{try{return JSON.parse(o.shipping_address)}catch{return {}}})():(o.shipping_address||{});
   return {...o,customer_name:address.recipient_name||address.full_name||address.name||o.email,
    items:(items.data||[]).filter((i:any)=>i.order_id===o.id)};
  });
  const customers=(authUsers.data.users||[]).filter((u:any)=>u.app_metadata?.role!=='admin');
  const customerIds=customers.map((u:any)=>u.id);
  const [profileRows,locationRows,customerRows]=customerIds.length?await Promise.all([
   db.from('profiles').select('id,phone,full_name').in('id',customerIds),
   db.from('customer_location_shares').select('user_id,latitude,longitude,accuracy_m,updated_at').in('user_id',customerIds),
   db.from('customers').select('id,auth_user_id').in('auth_user_id',customerIds)
  ]):[{data:[],error:null},{data:[],error:null},{data:[],error:null}];
  if(profileRows.error)throw profileRows.error;if(customerRows.error)throw customerRows.error;const safeLocationRows=locationRows.error?{data:[]}:locationRows;
  const optionalProfiles=customerIds.length?await db.from('profiles').select('id,date_of_birth,gender,interests,personalization_consent,location_city,location_state,location_country').in('id',customerIds):{data:[],error:null};
  if(optionalProfiles.error&&!['42703','PGRST204','PGRST205'].includes(optionalProfiles.error.code||''))throw optionalProfiles.error;
  const optionalProfileById=new Map((optionalProfiles.data||[]).map((p:any)=>[p.id,p]));
  const profileById=new Map((profileRows.data||[]).map((p:any)=>[p.id,{...p,...(optionalProfileById.get(p.id)||{})}]));
  const locationById=new Map((safeLocationRows.data||[]).map((p:any)=>[p.user_id,p]));
  const customerIdByUser=new Map((customerRows.data||[]).map((c:any)=>[c.auth_user_id,c.id]));
  const customerRecordIds=(customerRows.data||[]).map((c:any)=>c.id);
  const addressResult=customerRecordIds.length?await db.from('customer_addresses').select('customer_id,recipient_name,phone,line1,line2,city,state,postal_code,country,is_default').in('customer_id',customerRecordIds).order('is_default',{ascending:false}):{data:[],error:null};
  if(addressResult.error)throw addressResult.error;
  const addressesByCustomer=new Map<string,any[]>();
  for(const address of addressResult.data||[]){const rows=addressesByCustomer.get(address.customer_id)||[];rows.push(address);addressesByCustomer.set(address.customer_id,rows);}
  const statuses=['pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned','refunded'];
  const statusCounts=Object.fromEntries(statuses.map(status=>[status,allOrders.filter(o=>o.status===status).length]));
  const validRevenue=allOrders.filter(o=>o.payment_status==='paid'&&!['cancelled','refunded'].includes(o.status));
  const revenue=validRevenue.reduce((sum,o)=>sum+Number(o.grand_total||0),0);
  const now=new Date(),daily=Array.from({length:7},(_,i)=>{const d=new Date(now);d.setDate(now.getDate()-(6-i));const key=d.toISOString().slice(0,10);const rows=validRevenue.filter(o=>String(o.created_at).slice(0,10)===key);return {date:key,orders:rows.length,revenue:rows.reduce((sum,o)=>sum+Number(o.grand_total||0),0)}});
  const bestSellingTotals=new Map<string,{name:string;quantity:number;revenue:number}>();
  const paidOrderIds=validRevenue.map((o:any)=>o.id);
  for(let i=0;i<paidOrderIds.length;i+=500){
   const chunk=paidOrderIds.slice(i,i+500);
   const {data:paidItems,error:paidItemsError}=await db.from('order_items').select('product_name,quantity,line_total').in('order_id',chunk);
   if(paidItemsError)throw paidItemsError;
   for(const row of paidItems||[]){
    const key=String(row.product_name||'Product');
    const current=bestSellingTotals.get(key)||{name:key,quantity:0,revenue:0};
    current.quantity+=Number(row.quantity||0);current.revenue+=Number(row.line_total||0);
    bestSellingTotals.set(key,current);
   }
  }
  const bestSelling=[...bestSellingTotals.values()].sort((a,b)=>b.quantity-a.quantity).slice(0,5);
  const emails=new Set(allOrders.map((o:any)=>String(o.email||'').toLowerCase()).filter(Boolean));
  return NextResponse.json({stats:{orders:allOrders.length,products:productRows.data?.length||0,
   customers:Math.max(emails.size,customers.length),revenue,sales:validRevenue.length,
   pending:statusCounts.pending,processing:statusCounts.processing,packed:statusCounts.packed,shipped:statusCounts.shipped,outForDelivery:statusCounts.out_for_delivery,
   delivered:statusCounts.delivered,cancelled:statusCounts.cancelled,returned:statusCounts.returned,refunded:statusCounts.refunded,
   pendingPayments:pendingPayments.count||0,lowStock:(productRows.data||[]).filter((p:any)=>p.status==='active'&&Number(p.stock_quantity)<=Number(p.low_stock_threshold??5)).length,outOfStock:outOfStock.count||0},
   statusCounts,daily,bestSelling,lowStockProducts:(productRows.data||[]).filter((p:any)=>p.status==='active'&&Number(p.stock_quantity)<=5).slice(0,10),
   recentCustomers:customers.slice(0,8).map((u:any)=>({id:u.id,email:u.email||'',name:u.user_metadata?.full_name||u.user_metadata?.name||'',created_at:u.created_at})),
   recent:recentWithItems,users:customers.map((u:any)=>{const p:any=profileById.get(u.id)||{};return {id:u.id,email:u.email||'',
    name:p.full_name||u.user_metadata?.full_name||u.user_metadata?.name||'',phone:p.phone||u.user_metadata?.phone||u.phone||'',
    date_of_birth:p.personalization_consent===true?p.date_of_birth||null:null,gender:p.personalization_consent===true?p.gender||null:null,interests:p.personalization_consent===true?(p.interests||[]):[],personalization_consent:p.personalization_consent===true,
    location:[p.location_city,p.location_state,p.location_country].filter(Boolean).join(', '),location_share:(()=>{const l:any=locationById.get(u.id);return l?{latitude:l.latitude,longitude:l.longitude,accuracy_m:l.accuracy_m,updated_at:l.updated_at}:null})(),location_shared:locationById.has(u.id),addresses:addressesByCustomer.get(customerIdByUser.get(u.id) as string)||[],
    role:u.app_metadata?.role||'customer',created_at:u.created_at,last_sign_in_at:u.last_sign_in_at||null};})});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to load store overview.'},{status:403});}
}
export async function PATCH(req:Request){
 try{
  const db=await admin(req),body=await req.json();
  if(body.action==='move_to_bin'||body.action==='restore'){
   const archived_at=body.action==='move_to_bin'?new Date().toISOString():null;
   const {data,error}=await db.from('orders').update({archived_at,updated_at:new Date().toISOString()}).eq('id',body.id).select('id,order_number,archived_at').single();
   if(error)throw error;
   await db.from('admin_activity_log').insert({action:body.action==='move_to_bin'?'order_moved_to_bin':'order_restored',entity_type:'order',entity_id:data.id,details:{order_number:data.order_number}});
   return NextResponse.json({order:data});
  }
  const allowed=['pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned','refunded'];
  if(!body.id||!allowed.includes(body.status))return NextResponse.json({error:'Invalid order update.'},{status:400});
  const {data,error}=await db.from('orders').update({status:body.status,updated_at:new Date().toISOString()})
   .eq('id',body.id).select('id,order_number,status').single();
  if(error)throw error;return NextResponse.json({order:data});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to update order.'},{status:400});}
}
export async function DELETE(req:Request){
 try{
  const db=await admin(req),body=await req.json();
  if(!body.id)return NextResponse.json({error:'Order ID is required.'},{status:400});
  const {data:order,error:readError}=await db.from('orders').select('id,status').eq('id',body.id).single();
  if(readError)throw readError;
  if(order.status!=='cancelled')return NextResponse.json({error:'Only cancelled orders can be removed. Cancel the order first.'},{status:409});
  const {error}=await db.from('orders').delete().eq('id',body.id);if(error)throw error;
  return NextResponse.json({deleted:true,id:body.id});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to remove order.'},{status:400});}
}
