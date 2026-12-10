'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
type Product={id:string;name:string;slug:string;category?:any;category_id?:string;price:number;compare_at_price?:number;image?:string;images?:any;short_description?:string;stock_quantity?:number;availability_status?:string};
type Category={id:string;name:string;slug:string;parent_id?:string|null};
const label=(s:string)=>s.split('-').map(x=>x.charAt(0).toUpperCase()+x.slice(1)).join(' ');
const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
export function CategoryProducts({slug}:{slug:string}){
 const [products,setProducts]=useState<Product[]>([]);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState('');
 const [categoryName,setCategoryName]=useState(label(slug));
 useEffect(()=>{
  let active=true;
  setLoading(true);setError('');setProducts([]);
  void(async()=>{
   try{
    if(!supabase)throw new Error('The live catalogue is not configured. Please try again later.');
    const {data:category,error:categoryError}=await supabase.from('categories').select('id,name,slug,parent_id').eq('slug',slug).eq('is_active',true).maybeSingle();
    if(categoryError)throw categoryError;
    if(!category){if(active){setCategoryName(label(slug));setProducts([])}return;}
    if(active)setCategoryName(category.name);
    const {data:children,error:childrenError}=await supabase.from('categories').select('id').eq('parent_id',category.id).eq('is_active',true);
    if(childrenError)throw childrenError;
    // The children query selects only IDs, so let TypeScript infer the row shape.
    const ids=[category.id,...(children||[]).map(item=>item.id)];
    const {data,error:productError}=await supabase.from('products').select('id,name,slug,category_id,category:categories(name),price,compare_at_price,stock_quantity,availability_status,images,short_description').eq('status','active').eq('is_visible',true).is('archived_at',null).in('category_id',ids).order('created_at',{ascending:false});
    if(productError)throw productError;
    if(active)setProducts((data||[]) as Product[]);
   }catch(reason:any){if(active)setError(reason?.message||'Unable to load this collection.');}
   finally{if(active)setLoading(false);}
  })();
  return()=>{active=false};
 },[slug]);
 return <section className="category-products-panel glass"><div className="category-products-heading"><div><span className="eyebrow">✦ SHOP THE COLLECTION</span><h2>{categoryName}</h2><p>{loading?'Loading current catalogue…':products.length?'Explore '+products.length+' listed products in this category.':'There are no listed products in this category yet.'}</p></div><span className="category-products-count">{products.length} products</span></div>
 {loading?<div className="category-empty" role="status"><p>Loading live products…</p></div>:error?<div className="category-empty" role="alert"><p>Catalogue temporarily unavailable. {error}</p><button type="button" className="btn gold" onClick={()=>location.reload()}>Try again →</button></div>:products.length?<div className="category-product-grid">{products.map(p=>{const img=Array.isArray(p.images)&&p.images.length?(typeof p.images[0]==='string'?p.images[0]:p.images[0]?.url||p.images[0]?.image_url):p.image;const unavailable=Number(p.stock_quantity??0)<1||p.availability_status==='out_of_stock'||p.availability_status==='coming_soon';return <article className="category-product-card glass" key={p.id}><Link href={'/product/'+p.slug} className="category-product-image">{img&&<img src={img} alt={p.name} loading="lazy"/>}</Link><div className="category-product-info"><small>{typeof p.category==='string'?p.category:p.category?.name||categoryName}</small><Link href={'/product/'+p.slug}><b>{p.name}</b></Link><p>{p.short_description||'Explore product details and availability.'}</p><div className="category-product-price"><strong>{money(p.price)}</strong>{p.compare_at_price&&<del>{money(p.compare_at_price)}</del>}</div><span className={unavailable?'stock-no':'stock-ok'}>{p.availability_status==='coming_soon'?'Available soon':unavailable?'Out of stock':'In stock'}</span><Link className="btn gold" href={'/product/'+p.slug}>{unavailable?'View availability':'View product'} →</Link></div></article>})}</div>:<div className="category-empty"><p>We’re adding products to this collection. Browse the complete AURIX catalogue in the meantime.</p><Link className="btn gold" href="/products">Browse all products →</Link></div>}</section>
}
