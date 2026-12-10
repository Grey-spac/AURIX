import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const noStore={'Cache-Control':'no-store'};
function response(body:any,status=200){return NextResponse.json(body,{status,headers:noStore});}
async function adminClient(req:Request){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
 const pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 const secret=process.env.SUPABASE_SECRET_KEY;
 const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
 if(!url||!pub||!secret||!token) return {error:response({error:'Administrator authentication required.'},401)};
 const verifier=createClient(url,pub,{auth:{autoRefreshToken:false,persistSession:false}});
 const {data,error}=await verifier.auth.getUser(token);
 if(error||!data.user||data.user.app_metadata?.role!=='admin') return {error:response({error:'Administrator permission required.'},403)};
 return {db:createClient(url,secret,{auth:{autoRefreshToken:false,persistSession:false}}),user:data.user};
}
export async function GET(req:Request){
 const auth=await adminClient(req); if('error' in auth)return auth.error;
 try{
  const {searchParams}=new URL(req.url);
  const from=searchParams.get('from'),to=searchParams.get('to');
  if((from&&!/^\d{4}-\d{2}-\d{2}$/.test(from))||(to&&!/^\d{4}-\d{2}-\d{2}$/.test(to)))return response({error:'Invalid date range.'},400);
  let expensesQuery=auth.db.from('finance_expenses').select('*').order('expense_date',{ascending:false}).limit(500);
  let ordersQuery=auth.db.from('orders').select('id,order_number,created_at,grand_total,payment_status,status').eq('payment_status','paid').limit(5000);
  let itemsQuery=auth.db.from('order_items').select('id,order_id,quantity,unit_price,line_total,unit_cost_snapshot,cost_snapshot_at').limit(10000);
  if(from){expensesQuery=expensesQuery.gte('expense_date',from);ordersQuery=ordersQuery.gte('created_at',from+'T00:00:00');}
  if(to){expensesQuery=expensesQuery.lte('expense_date',to);ordersQuery=ordersQuery.lte('created_at',to+'T23:59:59.999');}
  const [er,cr,or,ir,gr,tr]=await Promise.all([
   expensesQuery,auth.db.from('finance_expense_categories').select('id,name').eq('is_active',true).order('name'),
   ordersQuery,itemsQuery,auth.db.from('finance_gateway_fees').select('fee_amount,fee_tax_amount,status,order_id').limit(5000),
   auth.db.from('finance_tax_entries').select('taxable_amount,tax_rate,tax_amount,filing_status,order_id').limit(5000)
  ]);
  for(const r of [er,cr,or,ir,gr,tr])if(r.error)throw r.error;
  const orders=or.data||[], orderIds=new Set(orders.map((o:any)=>o.id));
  const items=(ir.data||[]).filter((i:any)=>orderIds.has(i.order_id));
  const expenses=er.data||[];
  const revenue=orders.reduce((s:number,o:any)=>s+Number(o.grand_total||0),0);
  const knownItems=items.filter((i:any)=>i.unit_cost_snapshot!==null&&i.unit_cost_snapshot!==undefined);
  const cogs=knownItems.reduce((s:number,i:any)=>s+Number(i.unit_cost_snapshot)*Number(i.quantity),0);
  const grossProfit=revenue-cogs;
  const expenseTotal=expenses.filter((e:any)=>e.status==='recorded').reduce((s:number,e:any)=>s+Number(e.amount||0),0);
  const fees=(gr.data||[]).filter((f:any)=>!f.order_id||orderIds.has(f.order_id)).reduce((s:number,f:any)=>s+Number(f.fee_amount||0)+Number(f.fee_tax_amount||0),0);
  const complete=items.length===0||knownItems.length===items.length;
  return response({
   summary:{revenue,cogs:complete?cogs:null,grossProfit:complete?grossProfit:null,expenses:expenseTotal,gatewayFees:fees,netResult:complete?grossProfit-expenseTotal-fees:null,paidOrders:orders.length,itemsWithCost:knownItems.length,itemsWithoutCost:items.length-knownItems.length,profitComplete:complete},
   expenses,categories:cr.data||[],gatewayFees:gr.data||[],taxEntries:tr.data||[],
   recentOrders:orders.slice(0,20)
  });
 }catch(e:any){return response({error:e?.message||'Unable to load finance records.'},500);}
}
export async function POST(req:Request){
 const auth=await adminClient(req); if('error' in auth)return auth.error;
 try{
  const b=await req.json();
  const amount=Number(b.amount),tax=Number(b.tax_amount||0);
  if(!b.description||String(b.description).trim().length>240||!b.category_name||String(b.category_name).length>80||
    !Number.isFinite(amount)||amount<=0||amount>100000000||!Number.isFinite(tax)||tax<0||tax>amount||
    (b.expense_date&&!/^\d{4}-\d{2}-\d{2}$/.test(b.expense_date)))return response({error:'Enter a valid expense description, category, date and amount.'},400);
  const payload={expense_date:b.expense_date||new Date().toISOString().slice(0,10),category_id:b.category_id||null,
   category_name:String(b.category_name).trim(),description:String(b.description).trim(),vendor:b.vendor?String(b.vendor).slice(0,120):null,
   amount,tax_amount:tax,payment_method:b.payment_method?String(b.payment_method).slice(0,50):null,
   reference_number:b.reference_number?String(b.reference_number).slice(0,100):null,notes:b.notes?String(b.notes).slice(0,1000):null,created_by:auth.user.id};
  const {data,error}=await auth.db.from('finance_expenses').insert(payload).select('*').single();
  if(error)throw error;
  await auth.db.from('finance_audit_log').insert({actor_id:auth.user.id,action:'expense.created',entity_type:'finance_expense',entity_id:data.id,details:{amount:data.amount,category:data.category_name}});
  return response({expense:data},201);
 }catch(e:any){return response({error:e?.message||'Unable to save expense.'},500);}
}
export async function PATCH(req:Request){
 const auth=await adminClient(req); if('error' in auth)return auth.error;
 try{
  const b=await req.json();
  if(!b.id||b.status!=='void')return response({error:'Only a valid expense void action is allowed.'},400);
  const {data,error}=await auth.db.from('finance_expenses').update({status:'void',updated_at:new Date().toISOString()}).eq('id',b.id).eq('status','recorded').select('*').single();
  if(error)throw error;
  await auth.db.from('finance_audit_log').insert({actor_id:auth.user.id,action:'expense.voided',entity_type:'finance_expense',entity_id:data.id,details:{amount:data.amount}});
  return response({expense:data});
 }catch(e:any){return response({error:e?.message||'Unable to void expense.'},500);}
}
