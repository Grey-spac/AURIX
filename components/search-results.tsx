'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';

type Product={id:string;name:string;slug:string;price:number;compare_at_price?:number|null;short_description?:string|null;images?:any;category_id?:string|null};
type Category={id:string;name:string;slug:string;image_url?:string|null};
type Brand={id:string;name:string;slug:string;logo_url?:string|null;description?:string|null};
const money=(n:number)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(n||0);
export function SearchResults(){
 const params=useSearchParams();const query=(params.get('q')||'').trim();
 const [products,setProducts]=useState<Product[]>([]),[categories,setCategories]=useState<Category[]>([]),[subcategories,setSubcategories]=useState<Category[]>([]),[brands,setBrands]=useState<Brand[]>([]);
 const [loading,setLoading]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let active=true;setLoading(true);setError('');const timer=window.setTimeout(()=>{void runSearch()},280);async function runSearch(){
  if(!query){if(active){setProducts([]);setCategories([]);setSubcategories([]);setBrands([]);setLoading(false)}return}
  try{const response=await fetch('/api/catalog?'+new URLSearchParams({q:query,mode:'all',limit:'48'}).toString(),{cache:'no-store'});const data=await response.json();if(!response.ok)throw new Error(data.error||'Search is temporarily unavailable.');if(active){setProducts(data.products||[]);setCategories(data.categories||[]);setSubcategories(data.subcategories||[]);setBrands(data.brands||[]);}}catch(reason:any){if(active)setError(reason.message||'Unable to search the catalogue.')}finally{if(active)setLoading(false)}}
  return()=>{active=false;window.clearTimeout(timer)};
 },[query]);
 return <section className="category-products-panel glass search-results-page">
  <div className="category-products-heading"><div><span className="eyebrow">✦ SEARCH AURIX</span><h2>{query?'Results for “'+query+'”':'Find your favourite'}</h2><p>Search across products, categories and brands.</p></div><span className="category-products-count">{products.length+categories.length+subcategories.length+brands.length} matches</span></div>
  {loading?<p>Searching the AURIX catalogue…</p>:error?<div className="category-empty"><p>{error}</p><button className="btn gold" onClick={()=>location.reload()}>Try again</button></div>:!query?<div className="category-empty"><p>Enter a product or category name in the search box to get started.</p><Link className="btn gold" href="/shop">Browse all products →</Link></div>:products.length||categories.length||brands.length?<>
   {categories.length>0&&<><h3>Categories</h3><div className="search-category-grid">{categories.map(category=><Link className="search-category-card glass" key={category.id} href={'/category/'+category.slug}>{category.image_url&&<img src={category.image_url} alt=""/>}<b>{category.name}</b><span>Explore category →</span></Link>)}</div></>}
   {subcategories.length>0&&<><h3>Subcategories</h3><div className="search-category-grid">{subcategories.map(category=><Link className="search-category-card glass" key={category.id} href={'/category/'+category.slug}><b>{category.name}</b><span>Explore subcategory →</span></Link>)}</div></>}
   {brands.length>0&&<><h3>Brands</h3><div className="search-category-grid">{brands.map(brand=><article className="search-category-card glass" key={brand.id}>{brand.logo_url&&<img src={brand.logo_url} alt=""/ >}<b>{brand.name}</b><span>{brand.description||'Brand profile'}</span><small>Product-to-brand links are not configured yet.</small></article>)}</div></>}
   {products.length>0&&<><h3>Products</h3><div className="category-product-grid">{products.map(product=>{const image=Array.isArray(product.images)&&product.images.length?(typeof product.images[0]==='string'?product.images[0]:product.images[0]?.url||product.images[0]?.image_url):'';return <article className="category-product-card glass" key={product.id}><Link className="category-product-image" href={'/product/'+product.slug}>{image&&<img src={image} alt={product.name} loading="lazy"/>}</Link><div className="category-product-info"><Link href={'/product/'+product.slug}><b>{product.name}</b></Link><p>{product.short_description||'Explore product details and availability.'}</p><strong>{money(Number(product.price))}</strong><Link className="btn gold" href={'/product/'+product.slug}>View product →</Link></div></article>})}</div></>}
  </>:<div className="category-empty"><p>No matching products, categories or brands found.</p><Link className="btn gold" href="/shop">Browse Shop All →</Link></div>}
 </section>;
}
