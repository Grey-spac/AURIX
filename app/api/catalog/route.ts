import {NextResponse} from 'next/server';
import {createClient} from '@supabase/supabase-js';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const fields='id,name,slug,short_description,description,price,compare_at_price,stock_quantity,availability_status,images,created_at,is_new,is_featured,is_best_seller,is_trending,is_visible,status,sku,category_id';

export async function GET(req:Request){
 try{
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key)return NextResponse.json({error:'Catalogue service is not configured.'},{status:503});
  const params=new URL(req.url).searchParams;
  const mode=params.get('mode')||'all';
  const q=(params.get('q')||'').trim().slice(0,80).replace(/[,%()]/g,' ');
  const page=Math.max(1,Math.min(10000,Number(params.get('page')||1)));
  const limit=Math.max(1,Math.min(48,Number(params.get('limit')||12)));
  const sort=params.get('sort')||'newest';
  const brandSlug=(params.get('brand')||'').trim().slice(0,100);
  const categorySlug=(params.get('category')||'').trim().slice(0,100);
  if(!['all','products','categories','new-arrivals','best-sellers','trending','deals','brands'].includes(mode))return NextResponse.json({error:'Invalid catalogue section.'},{status:400});
  if(!['newest','price-asc','price-desc','name','popular'].includes(sort))return NextResponse.json({error:'Invalid sort order.'},{status:400});
  const db=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false}});
  let query=db.from('products').select(fields,{count:'exact'}).eq('status','active').eq('is_visible',true).is('archived_at',null);
  if(mode==='new-arrivals')query=query.eq('is_new',true);
  if(mode==='best-sellers')query=query.eq('is_best_seller',true);
  if(mode==='trending')query=query.eq('is_trending',true);
  if(mode==='deals')query=query.not('compare_at_price','is',null);
  let selectedBrand:any=null;
  if(brandSlug){
   const {data:brand,error:brandError}=await db.from('brands').select('id,name,slug,logo_url,description').eq('slug',brandSlug).eq('is_active',true).maybeSingle();
   if(brandError)throw brandError;
   if(!brand)return NextResponse.json({products:[],categories:[],brands:[],brand:null,brandMappingAvailable:false,page,limit,total:0,totalPages:0});
   selectedBrand=brand;
  }
  if(categorySlug){const {data:category,error:categoryError}=await db.from('categories').select('id,parent_id').eq('slug',categorySlug).eq('is_active',true).maybeSingle();if(categoryError)throw categoryError;if(!category)return NextResponse.json({products:[],categories:[],brands:[],page,limit,total:0,totalPages:0});const categoryIds=[category.id];const children=await db.from('categories').select('id').eq('parent_id',category.id).eq('is_active',true);if(children.error)throw children.error;categoryIds.push(...(children.data||[]).map((item:any)=>item.id));query=query.in('category_id',categoryIds);}
  if(q)query=query.or('name.ilike.%'+q+'%,sku.ilike.%'+q+'%,short_description.ilike.%'+q+'%');
  if(sort==='price-asc')query=query.order('price',{ascending:true});
  else if(sort==='price-desc')query=query.order('price',{ascending:false});
  else if(sort==='name')query=query.order('name',{ascending:true});
  else if(sort==='popular')query=query.order('is_best_seller',{ascending:false}).order('is_featured',{ascending:false}).order('created_at',{ascending:false});
  else query=query.order('created_at',{ascending:false});
  const from=(page-1)*limit;
  const {data,error,count}=await query.range(from,from+limit-1);
  if(error)throw error;
  let categories:any[]=[];
  let brands:any[]=[];
  let subcategories:any[]=[];
  if(q){
   const [categoryResult,brandResult]=await Promise.all([
    db.from('categories').select('id,name,slug,image_url,parent_id').eq('is_active',true).ilike('name','%'+q+'%').limit(12),
    db.from('brands').select('id,name,slug,logo_url').eq('is_active',true).ilike('name','%'+q+'%').limit(12)
   ]);
   if(categoryResult.error)throw categoryResult.error;
   if(brandResult.error)throw brandResult.error;
   categories=(categoryResult.data||[]).filter((item:any)=>!item.parent_id);
   subcategories=(categoryResult.data||[]).filter((item:any)=>!!item.parent_id);
   brands=brandResult.data||[];
   if(categories.length||subcategories.length){
    const ids=[...categories,...subcategories].map((item:any)=>item.id);
    const categoryProducts=await db.from('products').select(fields).eq('status','active').eq('is_visible',true).is('archived_at',null).in('category_id',ids).limit(24);
    if(categoryProducts.error)throw categoryProducts.error;
    const merged=new Map<string,any>();
    [...(data||[]),...(categoryProducts.data||[])].forEach((item:any)=>merged.set(item.id,item));
    const all=[...merged.values()];
    return NextResponse.json({products:all,categories,subcategories,brands,brand:selectedBrand,brandMappingAvailable:false,page:1,limit:all.length,total:all.length,totalPages:1},{headers:{'Cache-Control':'no-store'}});
   }
  }
  return NextResponse.json({products:data||[],categories,subcategories,brands,brand:selectedBrand,brandMappingAvailable:false,page,limit,total:count||0,totalPages:Math.ceil((count||0)/limit)},{headers:{'Cache-Control':'no-store'}});
 }catch(e:any){
  return NextResponse.json({error:e?.message||'Unable to load the product catalogue.'},{status:500,headers:{'Cache-Control':'no-store'}});
 }
}
