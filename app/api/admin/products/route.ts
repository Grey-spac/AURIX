import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';
export const runtime='nodejs';
async function clients(req:Request){
 const token=req.headers.get('authorization')?.replace(/^Bearer\s+/i,'');
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,pub=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,key=process.env.SUPABASE_SECRET_KEY;
 if(!token||!url||!pub||!key)throw new Error('Administrator sign-in required.');
 const auth=createClient(url,pub,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await auth.auth.getUser(token);
 if(error||!data.user||data.user.app_metadata?.role!=='admin')throw new Error('Administrator permission required.');
 return {db:createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}}),user:data.user};
}
const clean=(v:any)=>String(v??'').trim();
function productInput(b:any){
 const name=clean(b.name),slug=clean(b.slug)||name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
 const price=Number(b.price),stock=Number(b.stock_quantity??0),cost=b.cost_price===''||b.cost_price==null?null:Number(b.cost_price),threshold=Number(b.low_stock_threshold??5),reserved=Number(b.reserved_stock??0),compare=b.compare_at_price===''||b.compare_at_price==null?null:Number(b.compare_at_price);
 if(name.length<2||!slug||!Number.isFinite(price)||price<0||!Number.isInteger(stock)||stock<0)throw new Error('Enter a product name, valid price and non-negative whole-number stock.');
 if(cost!==null&&(!Number.isFinite(cost)||cost<0))throw new Error('Cost price must be a valid non-negative amount.');
 if(!Number.isInteger(threshold)||threshold<0||!Number.isInteger(reserved)||reserved<0)throw new Error('Stock threshold and reserved stock must be non-negative whole numbers.');
 if(compare!==null&&(!Number.isFinite(compare)||compare<price))throw new Error('Compare-at price must be greater than or equal to the selling price.');
 const requested=['available','out_of_stock','coming_soon'].includes(b.availability_status)?b.availability_status:(stock>0?'available':'out_of_stock');const availability=requested==='coming_soon'?'coming_soon':(stock>0&&requested==='available'?'available':'out_of_stock');
 return {name,slug,sku:clean(b.sku)||null,category_id:clean(b.category_id)||null,short_description:clean(b.short_description)||null,description:clean(b.description)||null,price,compare_at_price:compare,stock_quantity:stock,status:['draft','active','archived'].includes(b.status)?b.status:'draft',availability_status:availability,availability_note:clean(b.availability_note)||null,sale_starts_at:b.sale_starts_at?new Date(b.sale_starts_at).toISOString():null,sale_ends_at:b.sale_ends_at?new Date(b.sale_ends_at).toISOString():null,is_featured:!!b.is_featured,is_new:!!b.is_new,is_best_seller:!!b.is_best_seller,is_trending:!!b.is_trending,is_visible:b.is_visible!==false,barcode:clean(b.barcode)||null,cost_price:cost,video_urls:Array.isArray(b.video_urls)?b.video_urls.filter((x:any)=>typeof x==='string'&&x.trim()).slice(0,10):[],tags:Array.isArray(b.tags)?b.tags.map((x:any)=>clean(x)).filter(Boolean).slice(0,30):[],scheduled_publish_at:b.scheduled_publish_at?new Date(b.scheduled_publish_at).toISOString():null,low_stock_threshold:Math.max(0,Number(b.low_stock_threshold??5)),reserved_stock:Math.max(0,Number(b.reserved_stock??0)),images:Array.isArray(b.images)?b.images.filter((x:any)=>typeof x==='string'&&x.trim()).slice(0,10):[],updated_at:new Date().toISOString()};
}
export async function GET(req:Request){try{const {db}=await clients(req);const bin=new URL(req.url).searchParams.get('bin')==='products';let productQuery=db.from('products').select('id,name,slug,sku,category_id,short_description,description,price,compare_at_price,stock_quantity,status,availability_status,availability_note,sale_starts_at,sale_ends_at,is_featured,is_new,is_best_seller,is_trending,is_visible,barcode,cost_price,video_urls,tags,scheduled_publish_at,low_stock_threshold,reserved_stock,images,created_at,updated_at,archived_at').order('updated_at',{ascending:false}).limit(500);productQuery=bin?productQuery.not('archived_at','is',null):productQuery.is('archived_at',null);const [products,categories,subs]=await Promise.all([productQuery,db.from('categories').select('id,name,slug').eq('is_active',true).order('name'),db.from('product_availability_subscriptions').select('id,product_id,email,created_at,is_notified').eq('is_notified',false).order('created_at',{ascending:false}).limit(500)]);if(products.error)throw products.error;if(categories.error)throw categories.error;if(subs.error)throw subs.error;return NextResponse.json({products:products.data||[],categories:categories.data||[],notifications:subs.data||[]})}catch(e:any){return NextResponse.json({error:e.message},{status:403})}}
export async function POST(req:Request){try{const {db,user}=await clients(req),body=await req.json(),payload=productInput(body);const {data,error}=await db.from('products').insert(payload).select('*').single();if(error)throw error;await db.from('admin_activity_log').insert({admin_user_id:user.id,action:'product_created',entity_type:'product',entity_id:data.id,details:{name:data.name}});return NextResponse.json({product:data},{status:201})}catch(e:any){return NextResponse.json({error:e.message||'Unable to create product.'},{status:400})}}
export async function PATCH(req:Request){try{
 const {db,user}=await clients(req),body=await req.json();
 if(!body.id)throw new Error('Product ID is required.');
 const payload=productInput(body);
 const {stock_quantity:targetStock,availability_status:targetAvailability,...productFields}=payload;
 const {error:stockError}=await db.rpc('admin_set_product_stock',{
  p_product_id:body.id,
  p_target_stock:targetStock,
  p_availability_status:targetAvailability,
  p_created_by:user.id,
  p_note:'Stock updated from the admin product editor',
 });
 if(stockError)throw stockError;
 const {data,error}=await db.from('products').update(productFields).eq('id',body.id).select('*').single();
 if(error)throw error;
 const {error:auditError}=await db.from('admin_activity_log').insert({
  admin_user_id:user.id,action:'product_updated',entity_type:'product',entity_id:data.id,
  details:{name:data.name,stock_quantity:data.stock_quantity,status:data.status,availability_status:data.availability_status}
 });
 return NextResponse.json({product:data,...(auditError?{audit_warning:'Product updated, but the general activity entry could not be saved.'}:{})});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to update product.'},{status:400})}}
export async function DELETE(req:Request){try{
 const {db,user}=await clients(req),body=await req.json();if(!body.id)throw new Error('Product ID is required.');
 if(body.action==='permanent_delete'){
  if(body.confirmation!=='DELETE')return NextResponse.json({error:'Permanent deletion confirmation is required.'},{status:400});
  const {data:before,error:readError}=await db.from('products').select('id,name,archived_at').eq('id',body.id).single();if(readError)throw readError;
  if(!before.archived_at) return NextResponse.json({error:'Move this product to Bin before permanently deleting it.'},{status:409});
  const {error}=await db.from('products').delete().eq('id',body.id);if(error)throw error;
  await db.from('admin_activity_log').insert({admin_user_id:user.id,action:'product_permanently_deleted',entity_type:'product',entity_id:body.id,details:{name:before.name}});
  return NextResponse.json({deleted:true,id:body.id});
 }
 const archived_at=body.action==='restore'?null:new Date().toISOString();
 const {data,error}=await db.from('products').update({archived_at,updated_at:new Date().toISOString()}).eq('id',body.id).select('id,name,archived_at').single();
 if(error)throw error;
 await db.from('admin_activity_log').insert({admin_user_id:user.id,action:body.action==='restore'?'product_restored':'product_moved_to_bin',entity_type:'product',entity_id:data.id,details:{name:data.name}});
 return NextResponse.json({product:data,archived:!!archived_at});
 }catch(e:any){return NextResponse.json({error:e.message||'Unable to update product bin.'},{status:400})}}
