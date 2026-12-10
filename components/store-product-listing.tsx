'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
import demoCatalog from '@/lib/demo-catalog.json';
import {resolveImageSrc,AURIX_ICON_SRC} from '@/lib/media';

const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
const labels:Record<string,string>={all:'Shop All',products:'All Products',categories:'Categories','new-arrivals':'New Arrivals','best-sellers':'Best Sellers',trending:'Trending',deals:'Deals',brands:'Brands'};
const fallbackGroups:Record<string,number[]>={all:[0,1,2,3,4,5],products:[0,1,2,3,4,5],categories:[0,1,2,3,4,5],'new-arrivals':[6,7,8,9,10,11],'best-sellers':[12,13,14,15,16,17],trending:[18,19,20,21,22,23],deals:[0,1,2,3,4,5],brands:[23,24,25,26,27,28]};

export function StoreProductListing({mode='all'}:{mode?:string}){
 const [rows,setRows]=useState<any[]>([]),[loading,setLoading]=useState(true),[query,setQuery]=useState(''),[sort,setSort]=useState('newest'),[page,setPage]=useState(1),[total,setTotal]=useState(0),[error,setError]=useState('');
 const catalogueMode=mode==='shop'?'all':mode;const limit=12,title=labels[mode]||'All Products',totalPages=Math.max(1,Math.ceil(total/limit));
 useEffect(()=>{setPage(1)},[mode,query,sort]);
 useEffect(()=>{let live=true;setLoading(true);setError('');
  if(!supabase){const demo=(demoCatalog as any[]);let picked=(fallbackGroups[mode]||fallbackGroups.all).map(i=>demo[i]).filter(Boolean);const term=query.toLowerCase();picked=picked.filter(p=>(p.name+' '+(p.short_description||'')+' '+(p.category||'')).toLowerCase().includes(term));if(sort==='price-asc')picked.sort((a,b)=>a.price-b.price);if(sort==='price-desc')picked.sort((a,b)=>b.price-a.price);if(live){setRows(picked.slice((page-1)*limit,page*limit));setTotal(picked.length);setLoading(false)}return()=>{live=false}}
  const params=new URLSearchParams({mode:catalogueMode,q:query,sort,page:String(page),limit:String(limit)});
  fetch('/api/catalog?'+params.toString(),{cache:'no-store'}).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error||'Unable to load products');if(live){setRows(d.products||[]);setTotal(d.total||0)}}).catch(e=>{if(live){setRows([]);setTotal(0);setError(e.message||'Catalogue unavailable')}}).finally(()=>{if(live)setLoading(false)});
  return()=>{live=false};
 },[mode,query,sort,page]);
 const filtered=useMemo(()=>rows,[rows]);
 return <section className="category-products-panel glass">
  <div className="category-products-heading"><div><span className="eyebrow">✦ AURIX LIVE CATALOGUE</span><h2>{title}</h2><p>Browse the catalogue, search products and sort the results.</p></div><span className="category-products-count">{total} products</span></div>
  <div className="catalogue-controls"><input className="admin-search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search product name, SKU or details…"/><select aria-label="Sort products" value={sort} onChange={e=>setSort(e.target.value)}><option value="newest">Newest first</option><option value="popular">Most popular</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option><option value="name">Name A–Z</option></select></div>
  {loading?<p>Loading products…</p>:error?<div className="category-empty"><p>{error}</p><button className="btn gold" onClick={()=>setPage(page)}>Retry</button></div>:filtered.length?<><div className="category-product-grid">{filtered.map((p:any)=>{const image=resolveImageSrc(Array.isArray(p.images)&&p.images.length?p.images[0]:p.image);const unavailable=p.availability_status==='coming_soon'?'coming_soon':p.availability_status==='out_of_stock'||Number(p.stock_quantity??1)<1?'out_of_stock':'';const old=Number(p.compare_at_price||0);return <article className="category-product-card glass" key={p.id||p.slug}><Link href={'/product/'+p.slug} className="category-product-image">{image&&<img src={image} alt={p.name} loading="lazy" onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=AURIX_ICON_SRC;}}/>}</Link><div className="category-product-info"><small>{p.brand?.name||p.category?.name||p.category||'AURIX selection'}</small><Link href={'/product/'+p.slug}><b>{p.name}</b></Link><p>{p.short_description||'Explore product details and availability.'}</p><div className="category-product-price"><strong>{money(Number(p.price))}</strong>{old>Number(p.price)&&<del>{money(old)}</del>}</div><span className={unavailable?'stock-no':'stock-ok'}>{unavailable==='coming_soon'?'Available soon':unavailable?'Out of stock':'In stock'}</span><Link className="btn gold" href={'/product/'+p.slug}>{unavailable?'View availability':'View product'} →</Link></div></article>})}</div><div className="catalogue-pagination"><button className="btn" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>← Previous</button><span>Page {page} of {totalPages}</span><button className="btn" disabled={page>=totalPages} onClick={()=>setPage(p=>p+1)}>Next →</button></div></>:<div className="category-empty"><p>No products match this search or section. Try another search or browse Shop All.</p><Link className="btn gold" href="/shop">Browse Shop All →</Link></div>}
 </section>
}
