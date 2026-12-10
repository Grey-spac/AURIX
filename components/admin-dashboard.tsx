'use client';
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {supabase} from '@/lib/supabase';
import styles from './admin-dashboard.module.css';
import {AdminFinance} from './admin-finance';
import {AdminModuleWorkspace} from './admin-module-workspace';
import {AdminMarketingTracking} from './admin-marketing-tracking';
import {AdminReviewWorkspace} from './admin-review-workspace';
const adminModules={
  "payments": {
    "title": "Payment & Transaction Management",
    "desc": "Payment records, verification and settlement operations.",
    "groups": [
      [
        "Transactions",
        "All transactions",
        "Successful payments",
        "Failed payments",
        "Pending payments",
        "COD orders",
        "Online payments",
        "UPI payments",
        "Transaction IDs",
        "Payment reports",
        "Settlement reports"
      ],
      [
        "Configuration",
        "Payment gateway settings",
        "Payment verification",
        "Refund processing",
        "Partial refunds",
        "Tax calculation",
        "GST configuration"
      ]
    ],
    "note": "Gateway verification, refunds, settlements and GST calculations require a configured payment provider and tax rules."
  },
  "shipping": {
    "title": "Shipping & Delivery Management",
    "desc": "Configure fulfilment rules and track shipments.",
    "groups": [
      [
        "Shipping setup",
        "Shipping methods",
        "Shipping charges",
        "Free shipping rules",
        "Shipping zones",
        "Pincode serviceability",
        "Delivery estimates",
        "COD availability",
        "Delivery restrictions"
      ],
      [
        "Fulfilment",
        "Courier integration",
        "Tracking management",
        "Shipping labels",
        "Shipment status",
        "Return shipping"
      ]
    ],
    "note": "Courier labels, live tracking and pincode checks require courier API credentials and serviceability data."
  },
  "discounts": {
    "title": "Discounts, Coupons & Offers",
    "desc": "Manage product offers and coupon campaigns.",
    "groups": [
      [
        "Offer rules",
        "Percentage discounts",
        "Fixed amount discounts",
        "Buy 1 Get 1 offers",
        "Product-wise discounts",
        "Category-wise discounts",
        "Minimum order value",
        "Maximum discount limit",
        "First order discount",
        "Customer-specific coupons",
        "Coupon expiry",
        "Coupon usage limits"
      ],
      [
        "Campaigns",
        "Automatic discounts",
        "Festival sales",
        "Flash sales",
        "Scheduled offers",
        "Live product offers"
      ]
    ],
    "note": "Product sale prices and sale windows are available in Product Editor. Coupon redemption and automatic discount rules need checkout integration."
  },
  "cms": {
    "title": "Website Content Management",
    "desc": "Control storefront content without editing application code.",
    "groups": [
      [
        "Homepage",
        "Homepage management",
        "Hero banners",
        "Desktop & mobile banners",
        "Category section",
        "Featured products",
        "Best sellers",
        "New arrivals",
        "Trending products",
        "Deals section",
        "Homepage section visibility",
        "Drag & drop section ordering"
      ],
      [
        "Site chrome & pages",
        "Header management",
        "Footer management",
        "Navigation menu",
        "Announcement bar",
        "Promotional popup",
        "Brand logos",
        "About Us",
        "Contact Us",
        "FAQ",
        "Privacy Policy",
        "Terms & Conditions",
        "Return & Refund Policy",
        "Shipping Policy",
        "Custom pages"
      ]
    ],
    "note": "Banner records and content tables exist in the database schema; visual drag-and-drop publishing and live section binding still need implementation."
  },
  "seo": {
    "title": "Marketing & SEO Management",
    "desc": "Search visibility, campaign tracking and customer acquisition.",
    "groups": [
      [
        "Technical SEO",
        "Global SEO settings",
        "Page-wise meta title & description",
        "SEO-friendly URL slugs",
        "Canonical URLs",
        "Robots meta tags",
        "XML sitemap",
        "Image alt text",
        "Open Graph settings",
        "Schema markup",
        "Product structured data",
        "Breadcrumb schema",
        "301 / 302 redirects"
      ],
      [
        "Marketing integrations",
        "Google Analytics 4",
        "Google Tag Manager",
        "Google Search Console",
        "Google Ads conversion tracking",
        "Meta Pixel & Conversions API",
        "Facebook & Instagram Catalog",
        "Google Merchant Center",
        "UTM tracking",
        "Campaign tracking"
      ],
      [
        "Marketing tools",
        "Email campaigns",
        "Promotional notifications",
        "Abandoned cart recovery",
        "Customer segmentation",
        "WhatsApp notifications",
        "Referral program",
        "Affiliate management",
        "Upselling & cross-selling"
      ]
    ],
    "note": "Tracking IDs and event hooks can be configured only after the relevant accounts and consent requirements are in place. Email, WhatsApp and ad APIs require provider credentials."
  },
  "reviews": {
    "title": "Reviews & Ratings Management",
    "desc": "Moderate customer feedback and product ratings.",
    "groups": [
      [
        "Review moderation",
        "All product reviews",
        "Approve / reject reviews",
        "Delete reviews",
        "Verified purchase badge",
        "Customer ratings",
        "Review images",
        "Review replies",
        "Featured reviews",
        "Reported reviews"
      ]
    ],
    "note": "The reviews table supports review records and moderation status. Image uploads, reply publishing and verified-purchase validation need additional workflow implementation."
  },
  "returns": {
    "title": "Returns, Refunds & Exchanges",
    "desc": "Track after-sales requests and resolutions.",
    "groups": [
      [
        "Returns & exchanges",
        "Return requests",
        "Approve / reject return",
        "Return reasons",
        "Exchange requests",
        "Refund requests",
        "Refund status",
        "Refund history",
        "Return shipping",
        "Replacement orders",
        "Return policy configuration"
      ]
    ],
    "note": "Order cancellation status exists. A full returns workflow and payment-provider refund execution must be connected before processing real refunds."
  },
  "analytics": {
    "title": "Reports & Business Analytics",
    "desc": "Understand store performance and export operational reports.",
    "groups": [
      [
        "Business reports",
        "Sales reports",
        "Revenue reports",
        "Profit & loss",
        "Product performance",
        "Category performance",
        "Customer analytics",
        "Order analytics",
        "Payment analytics",
        "Inventory reports",
        "Coupon performance"
      ],
      [
        "Growth metrics",
        "Conversion rate",
        "Average order value",
        "Cart abandonment",
        "Traffic analytics",
        "Marketing performance"
      ],
      [
        "Exports",
        "CSV export",
        "Excel export",
        "PDF reports"
      ]
    ],
    "note": "Revenue and order metrics can be derived from recorded orders. Profit, conversion, traffic and campaign attribution require cost, analytics and marketing data sources."
  },
  "settings": {
    "title": "Website Settings & Configuration",
    "desc": "Central configuration for the AURIX storefront.",
    "groups": [
      [
        "Brand & appearance",
        "Website name",
        "Website logo",
        "Favicon",
        "Website theme",
        "Light / dark mode",
        "Brand colours",
        "Typography"
      ],
      [
        "Store preferences",
        "Currency (INR)",
        "Country & region",
        "Time zone",
        "Language",
        "Contact information",
        "Email configuration",
        "WhatsApp configuration",
        "Social media links"
      ],
      [
        "Operations",
        "Maintenance mode",
        "Custom CSS",
        "Custom scripts",
        "Domain configuration"
      ]
    ],
    "note": "Public storefront settings should be saved through validated settings APIs. Secrets and provider credentials must remain server-side and never be exposed in browser settings."
  },
  "security": {
    "title": "Admin & Security Management",
    "desc": "Control administrator access and review sensitive actions.",
    "groups": [
      [
        "Accounts & roles",
        "Admin profile",
        "Multiple admin accounts",
        "Staff management",
        "Role-based access control",
        "Permission management",
        "Super Admin",
        "Order Manager",
        "Product Manager",
        "Inventory Manager",
        "Marketing Manager",
        "Customer Support"
      ],
      [
        "Security & audit",
        "Admin activity logs",
        "Login history",
        "Two-factor authentication",
        "Password management",
        "Session management",
        "Backup management",
        "Security alerts"
      ]
    ],
    "note": "Admin role is currently checked using Supabase app_metadata. Fine-grained staff permissions, MFA enforcement, backup automation and login audit need dedicated implementation."
  },
  "notifications": {
    "title": "Notifications & Communication",
    "desc": "Manage customer and administrator communication workflows.",
    "groups": [
      [
        "Order & store alerts",
        "New order notifications",
        "Payment confirmation",
        "Order status notifications",
        "Shipping notifications",
        "Delivery notifications",
        "Low stock notifications",
        "New customer notifications",
        "Return request notifications",
        "Refund notifications"
      ],
      [
        "Templates & preferences",
        "Email templates",
        "SMS templates",
        "WhatsApp templates",
        "Admin notification preferences",
        "Notify Me requests"
      ]
    ],
    "note": "Notify Me requests are stored. Automatic email, SMS and WhatsApp delivery requires an approved provider, templates and server-side credentials."
  },
  "advanced": {
    "title": "Advanced E-commerce Features",
    "desc": "Extend AURIX with retention, automation and integrations.",
    "groups": [
      [
        "Content & retention",
        "Blog management",
        "Blog categories",
        "Blog authors",
        "Draft & published posts",
        "Newsletter subscribers",
        "Wishlist analytics",
        "Abandoned cart management"
      ],
      [
        "Customer value",
        "Gift cards",
        "Store credit",
        "Loyalty points",
        "Referral rewards"
      ],
      [
        "Merchandising",
        "Product bundles",
        "Frequently bought together",
        "Recently viewed products",
        "Product recommendations"
      ],
      [
        "Platform & integrations",
        "Multi-currency support",
        "Multi-warehouse support",
        "API management",
        "Webhooks",
        "Third-party integrations"
      ]
    ],
    "note": "Some supporting tables already exist for blog, newsletter, wishlist and inventory. Gift cards, points, bundles, cart recovery, webhooks and warehouse workflows require dedicated services."
  }
} as const;
const empty=()=>({name:'',slug:'',sku:'',category_id:'',price:0,compare_at_price:'',stock_quantity:0,status:'draft',availability_status:'out_of_stock',availability_note:'',sale_starts_at:'',sale_ends_at:'',short_description:'',description:'',is_featured:false,is_new:false,is_best_seller:false,is_trending:false,is_visible:true,barcode:'',cost_price:'',video_urls:[] as string[],tags:[] as string[],scheduled_publish_at:'',low_stock_threshold:5,reserved_stock:0,images:[] as string[]});
export function AdminDashboard(){
 const [loading,setLoading]=useState(false);const [token,setToken]=useState(''),[profile,setProfile]=useState<any>(null),[products,setProducts]=useState<any[]>([]),[orders,setOrders]=useState<any[]>([]),[customers,setCustomers]=useState<any[]>([]),[stats,setStats]=useState<any>({}),[analytics,setAnalytics]=useState<any[]>([]),[bestSelling,setBestSelling]=useState<any[]>([]),[recentCustomers,setRecentCustomers]=useState<any[]>([]),[lowStockProducts,setLowStockProducts]=useState<any[]>([]),[statusCounts,setStatusCounts]=useState<any>({}),[requests,setRequests]=useState<any[]>([]),[returnRequests,setReturnRequests]=useState<any[]>([]),[returnNotes,setReturnNotes]=useState<Record<string,string>>({}),[inventoryMovements,setInventoryMovements]=useState<any[]>([]),[inventoryDelta,setInventoryDelta]=useState<Record<string,string>>({}),[inventoryReason,setInventoryReason]=useState<Record<string,string>>({}),[shippingOrders,setShippingOrders]=useState<any[]>([]),[shipmentForms,setShipmentForms]=useState<Record<string,any>>({}),[categories,setCategories]=useState<any[]>([]),[form,setForm]=useState<any>(empty()),[editing,setEditing]=useState(false),[tab,setTab]=useState('overview'),[error,setError]=useState(''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[filter,setFilter]=useState(''),[binOrders,setBinOrders]=useState<any[]>([]),[binProducts,setBinProducts]=useState<any[]>([]),[exportBusy,setExportBusy]=useState(''),[exportFormat,setExportFormat]=useState('xlsx');
 async function load(t:string){setLoading(true);setError('');try{const h={Authorization:'Bearer '+t};const [a,b,c]=await Promise.all([fetch('/api/admin/overview',{headers:h}),fetch('/api/admin/products',{headers:h}),fetch('/api/admin/returns',{headers:h})]);const x=await a.json(),y=await b.json(),z=await c.json();if(!a.ok)throw Error(x.error);if(!b.ok)throw Error(y.error);if(!c.ok)throw Error(z.error);setStats(x.stats||{});setAnalytics(x.daily||[]);setBestSelling(x.bestSelling||[]);setRecentCustomers(x.recentCustomers||[]);setLowStockProducts(x.lowStockProducts||[]);setStatusCounts(x.statusCounts||{});setOrders(x.recent||[]);setCustomers(x.users||[]);setProducts(y.products||[]);setCategories(y.categories||[]);setRequests(y.notifications||[]);setReturnRequests(z.requests||[])}finally{setLoading(false)}}
 useEffect(()=>{const requested=new URLSearchParams(window.location.search).get('tab');if(requested==='orders')setTab('orders');},[]);
 useEffect(()=>{(async()=>{const {data}=await supabase?.auth.getSession()||{data:{session:null}};if(!data.session){location.href='/admin/login';return}setProfile(data.session.user);if(data.session.user.app_metadata?.role!=='admin'){setError('Administrator permission required.');return}setToken(data.session.access_token);try{await load(data.session.access_token)}catch(e:any){setError(e.message)}})()},[]);
 async function save(e:any){e.preventDefault();setBusy(true);setError('');try{const body={...form,slug:form.slug||form.name.toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,''),price:Number(form.price),compare_at_price:form.compare_at_price===''?null:Number(form.compare_at_price),stock_quantity:Number(form.stock_quantity),sale_starts_at:form.sale_starts_at?new Date(form.sale_starts_at).toISOString():null,sale_ends_at:form.sale_ends_at?new Date(form.sale_ends_at).toISOString():null};const r=await fetch('/api/admin/products',{method:editing?'PATCH':'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error);await load(token);setForm(empty());setEditing(false);setTab('products');setMessage('Product saved successfully.')}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 function edit(p:any){const localDate=(value:any)=>value?new Date(value).toISOString().slice(0,16):'';setForm({...p,sale_starts_at:localDate(p.sale_starts_at),sale_ends_at:localDate(p.sale_ends_at),compare_at_price:p.compare_at_price??'',images:Array.isArray(p.images)?p.images.map((v:any)=>typeof v==='string'?v:v.url||''):[],video_urls:Array.isArray(p.video_urls)?p.video_urls:[],tags:Array.isArray(p.tags)?p.tags:[],cost_price:p.cost_price??'',scheduled_publish_at:localDate(p.scheduled_publish_at)});setEditing(true);setTab('editor')}
 async function archive(p:any){if(!confirm('Archive '+p.name+'?'))return;const r=await fetch('/api/admin/products',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:p.id})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token)}
 async function duplicateProduct(p:any){setBusy(true);setError('');try{const body={...p,name:p.name+' (Copy)',slug:p.slug+'-copy-'+Date.now(),sku:'',status:'draft',is_visible:false};const r=await fetch('/api/admin/products',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error);await load(token);setMessage('Draft copy created.');}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 async function updateOrder(id:string,status:string){const r=await fetch('/api/admin/overview',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,status})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token)}
 async function loadShipments(){const r=await fetch('/api/admin/shipments',{headers:{Authorization:'Bearer '+token},cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to load shipments.');setShippingOrders(d.orders||[]);setShipmentForms(Object.fromEntries((d.orders||[]).map((o:any)=>[o.id,{courier:o.shipment?.courier||o.courier_name||'',tracking_number:o.shipment?.tracking_number||o.tracking_number||'',tracking_url:o.shipment?.tracking_url||'',status:o.shipment?.status||'pending',note:''}])));}
 async function saveShipment(orderId:string){const form=shipmentForms[orderId]||{};setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/admin/shipments',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({order_id:orderId,...form})});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to save shipment.');await loadShipments();await load(token);setMessage('Shipment and customer tracking details updated.')}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 async function loadInventory(){const r=await fetch('/api/admin/inventory?limit=100',{headers:{Authorization:'Bearer '+token},cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to load inventory history.');setInventoryMovements(d.movements||[])}
 async function adjustInventory(product:any){const raw=inventoryDelta[product.id];const delta=Number(raw);if(!Number.isSafeInteger(delta)||delta===0){setError('Enter a non-zero whole-number stock adjustment.');return}setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/admin/inventory',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({product_id:product.id,quantity_delta:delta,reason:inventoryReason[product.id]||'admin_adjustment'})});const d=await r.json();if(!r.ok)throw Error(d.error||'Inventory update failed.');setInventoryDelta(old=>({...old,[product.id]:''}));await load(token);await loadInventory();setMessage('Stock updated. New available quantity: '+d.inventory.stock_quantity)}catch(e:any){setError(e.message)}finally{setBusy(false)}}
 async function updateReturnRequest(id:string,status:string){setBusy(true);setError('');setMessage('');try{const r=await fetch('/api/admin/returns',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,status,resolution_note:returnNotes[id]||''})});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to update return request.');setReturnRequests(old=>old.map(item=>item.id===id?{...item,...d.request}:item));setMessage('Return request updated: '+title(status));}catch(e:any){setError(e.message||'Unable to update return request.')}finally{setBusy(false)}}
 async function loadBin(t:string){const h={Authorization:'Bearer '+t};const [o,p]=await Promise.all([fetch('/api/admin/overview?bin=orders',{headers:h}),fetch('/api/admin/products?bin=products',{headers:h})]);const a=await o.json(),b=await p.json();if(!o.ok)throw Error(a.error);if(!p.ok)throw Error(b.error);setBinOrders(a.orders||[]);setBinProducts(b.products||[])}
 async function moveOrderToBin(id:string){if(!confirm('Move this order to Bin? It can be restored.'))return;const r=await fetch('/api/admin/overview',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,action:'move_to_bin'})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token)}
 async function restoreOrder(id:string){const r=await fetch('/api/admin/overview',{method:'PATCH',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,action:'restore'})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token);await loadBin(token)}
 async function moveProductToBin(p:any){if(!confirm('Move '+p.name+' to Bin?'))return;const r=await fetch('/api/admin/products',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:p.id,action:'move_to_bin'})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token)}
 async function restoreProduct(id:string){const r=await fetch('/api/admin/products',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id,action:'restore'})});const d=await r.json();if(!r.ok){setError(d.error);return}await load(token);await loadBin(token)}
 async function permanentlyDeleteProduct(p:any){if(!confirm('PERMANENTLY DELETE '+p.name+'? This cannot be undone.'))return;const confirmation=prompt('Type DELETE to confirm permanent deletion');if(confirmation!=='DELETE')return;const r=await fetch('/api/admin/products',{method:'DELETE',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({id:p.id,action:'permanent_delete',confirmation})});const d=await r.json();if(!r.ok){setError(d.error);return}await loadBin(token);setMessage('Product permanently deleted.')}
 async function exportData(scope:string,format=exportFormat){setExportBusy(scope);setError('');try{const r=await fetch('/api/admin/export?scope='+encodeURIComponent(scope)+'&format='+encodeURIComponent(format),{headers:{Authorization:'Bearer '+token},cache:'no-store'});if(!r.ok){const d=await r.json();throw Error(d.error||'Data export failed')}const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='aurix-'+scope+'-backup-'+new Date().toISOString().slice(0,10)+'.'+format;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);setMessage((format==='csv'?'Google Sheets-ready CSV':format.toUpperCase())+' export downloaded.')}catch(e:any){setError(e.message)}finally{setExportBusy('')}}

 const filtered=products.filter(p=>(p.name+' '+(p.sku||'')).toLowerCase().includes(filter.toLowerCase()));const money=(v:any)=>new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0}).format(Number(v)||0);const title=(v:string)=>v.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 return <section className={`content-panel glass admin-dashboard-panel aurix-admin-v2 ${styles.adminRoot}`}><header className="admin-control-header"><div className="admin-control-identity"><span className="eyebrow">✦ AURIX / COMMERCE ADMINISTRATION</span><h2>Store Control Room</h2><p>Manage orders, catalogue, inventory and promotions from one workspace.</p><span className="admin-session-email">{profile?.email||'Administrator'}</span></div><div className="admin-header-actions"><span className="admin-status-dot">● Admin access</span><Link className="btn" href="/">↩ Return to Website</Link><button className="btn" disabled={loading||!token} onClick={()=>load(token)}>{loading?'Refreshing…':'↻ Refresh data'}</button><button className="btn gold" onClick={()=>{setForm(empty());setEditing(false);setTab('editor')}}>＋ New product</button></div></header>{error&&<p role="alert" className="checkout-error">{error}</p>}{message&&<p role="status" className="admin-notice">{message}</p>}
 <nav className="admin-tabs" aria-label="Store management">{[['overview','Overview'],['finance','Accounting & Finance'],['bin','Bin'],['products','Products'],['inventory','Inventory'],['orders','Orders'],['customers','Customers'],['payments','Payments'],['shipping','Shipping'],['discounts','Discounts & Offers'],['cms','Website CMS'],['seo','SEO & Marketing'],['marketing','Marketing & Tracking'],['reviews','Reviews'],['returns','Returns'],['analytics','Analytics'],['settings','Settings'],['security','Admin & Security'],['notifications','Notifications'],['advanced','Advanced']].map(([k,v])=><button key={k} type="button" aria-current={tab===k?'page':undefined} className={tab===k?'active':''} onClick={()=>{setTab(k);if(k==='bin')loadBin(token).catch((e:any)=>setError(e.message));if(k==='inventory')loadInventory().catch((e:any)=>setError(e.message));if(k==='shipping')loadShipments().catch((e:any)=>setError(e.message))}}>{v}{k==='orders'&&orders.length>0?<span className="admin-tab-count">{orders.length}</span>:null}{k==='notifications'&&requests.length>0?<span className="admin-tab-count">{requests.length}</span>:null}{k==='returns'&&returnRequests.filter(r=>r.status==='requested').length>0?<span className="admin-tab-count">{returnRequests.filter(r=>r.status==='requested').length}</span>:null}</button>)}</nav>
 {tab==='finance'&&<AdminFinance token={token}/>}
 {tab==='marketing'&&<AdminMarketingTracking token={token}/>}
 {tab==='bin'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">RECYCLE BIN</span><h3>Moved to Bin</h3><p>Restore records or permanently delete products.</p></div><button className="btn" onClick={()=>loadBin(token).catch((e:any)=>setError(e.message))}>↻ Refresh Bin</button></div><h3>Orders ({binOrders.length})</h3>{binOrders.map(o=><article className="admin-order-summary glass" key={o.id}><div><b>{o.order_number}</b><small>{o.email}</small></div><strong>{money(o.grand_total)}</strong><button className="btn" onClick={()=>restoreOrder(o.id)}>Restore</button></article>)}{!binOrders.length&&<p className="admin-empty">No orders in Bin.</p>}<h3>Products ({binProducts.length})</h3>{binProducts.map(p=><article className="admin-product-row glass" key={p.id}><div className="admin-product-row-main"><b>{p.name}</b><small>{p.sku||p.slug}</small></div><button className="btn" onClick={()=>restoreProduct(p.id)}>Restore</button><button className="btn admin-archive-button" onClick={()=>permanentlyDeleteProduct(p)}>Delete Permanently</button></article>)}{!binProducts.length&&<p className="admin-empty">No products in Bin.</p>}</section>}
 {tab==='overview'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">STORE PERFORMANCE</span><h3>Business overview</h3><p>Key metrics and recent store activity</p></div></div><div className="admin-kpi-grid">{[['Total revenue',money(stats.revenue)],['Total sales',stats.sales],['Total orders',stats.orders],['Customers',stats.customers],['Products',products.length],['Pending orders',stats.pending],['Processing',stats.processing],['Packed',stats.packed],['Shipped',stats.shipped],['Out for delivery',stats.outForDelivery],['Delivered',stats.delivered],['Cancelled',stats.cancelled],['Returned',stats.returned],['Refunded',stats.refunded],['Pending payments',stats.pendingPayments],['Low stock alerts',stats.lowStock],['Out of stock',stats.outOfStock]].map(([k,v])=><article className="admin-kpi glass" key={String(k)}><small>{k}</small><b>{v??0}</b></article>)}</div><div className="admin-section-heading"><div><h3>Recent customer orders</h3><p>Latest orders across the storefront</p></div><button className="btn" onClick={()=>setTab('orders')}>View orders</button></div>{orders.length?<div className="admin-list">{orders.slice(0,6).map(o=><article className="admin-order-summary glass" key={o.id}><div><b>{o.order_number}</b><small>{o.customer_name||o.email}</small></div><strong>{money(o.grand_total)}</strong><span className={'admin-status-chip status-'+o.status}>{title(o.status)}</span></article>)}</div>:<p className="admin-empty">No customer orders yet.</p>}<div className="admin-overview-lower"><section className="admin-overview-card"><h3>Sales & revenue · last 7 days</h3><div className="admin-chart">{analytics.map(day=><div className="admin-chart-column" key={day.date}><div className="admin-chart-bar" style={{height:Math.max(5,day.revenue/(Math.max(...analytics.map(x=>x.revenue),1))*100)+'%'}} title={money(day.revenue)}></div><small>{new Date(day.date+'T00:00:00').toLocaleDateString('en-IN',{day:'2-digit',month:'short'})}</small></div>)}</div></section><section className="admin-overview-card"><h3>Best-selling products</h3>{bestSelling.length?bestSelling.map((p:any)=><div className="admin-mini-row" key={p.name}><b>{p.name}</b><span>{p.quantity} sold</span></div>):<p className="admin-empty">No sales data yet.</p>}</section><section className="admin-overview-card"><h3>Recent customers</h3>{recentCustomers.length?recentCustomers.map((c:any)=><div className="admin-mini-row" key={c.id}><b>{c.name||c.email||'Customer'}</b><span>{new Date(c.created_at).toLocaleDateString('en-IN')}</span></div>):<p className="admin-empty">No registered customers found.</p>}</section><section className="admin-overview-card"><h3>Low-stock alerts</h3>{lowStockProducts.length?lowStockProducts.map((p:any)=><div className="admin-mini-row" key={p.id}><b>{p.name}</b><span>{p.stock_quantity} left</span></div>):<p className="admin-empty">No low-stock products.</p>}</section></div><p className="admin-module-note"><b>Profit & loss is not yet calculated</b>Product cost prices, operating expenses, taxes and gateway fees are not currently stored as verified accounting inputs. Revenue above counts paid orders only; profit will remain unavailable until those inputs are configured.</p></section>}
 {tab==='orders'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">ORDER MANAGEMENT</span><h3>Customer orders</h3><p>Review order details and update fulfilment status</p></div><div className="admin-row-actions"><span className="admin-count-label">{orders.length} recent orders</span><button className="btn" onClick={()=>exportData('orders')} disabled={!!exportBusy}>{exportBusy==='orders'?'Preparing export…':'↓ Export data'}</button><button className="btn" onClick={()=>{setTab('bin');loadBin(token).catch((e:any)=>setError(e.message))}}>Open Bin</button></div></div><div className="admin-list">{orders.length?orders.map(o=><article className="admin-order-detail glass" key={o.id}><div className="admin-order-top"><div><span className="admin-order-id">{o.order_number}</span><h4>{o.customer_name||'Customer'}</h4><p>{o.email}{o.phone?' · '+o.phone:''}</p></div><div className="admin-order-total"><strong>{money(o.grand_total)}</strong><span className={'admin-status-chip status-'+o.status}>{title(o.status)}</span></div></div><div className="admin-order-bottom"><div className="admin-order-info"><small>SHIPPING ADDRESS</small><p>{typeof o.shipping_address==='string'?o.shipping_address:[o.shipping_address?.line1,o.shipping_address?.city,o.shipping_address?.state,o.shipping_address?.postal_code].filter(Boolean).join(', ')||'Not provided'}</p><small>ORDER ITEMS</small><p>{(o.items||[]).map((i:any)=>i.product_name+' × '+i.quantity).join(' · ')||'No items available'}</p></div><div className="admin-order-actions"><label className="admin-order-status-label">Update order status<select value={o.status} onChange={e=>updateOrder(o.id,e.target.value)}>{['pending','confirmed','processing','packed','shipped','out_for_delivery','delivered','cancelled','returned','refunded'].map(st=><option value={st} key={st}>{title(st)}</option>)}</select></label><button className="btn admin-archive-button" type="button" onClick={()=>moveOrderToBin(o.id)}>Move to Bin</button></div></div></article>):<p className="admin-empty">No customer orders yet.</p>}</div></section>}
 {tab==='returns'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">AFTER-SALES OPERATIONS</span><h3>Returns, exchanges & refunds</h3><p>Review customer requests, record decisions and follow each request through its allowed workflow.</p></div><div className="admin-row-actions"><span className="admin-count-label">{returnRequests.length} requests</span><button className="btn" onClick={()=>load(token).catch((e:any)=>setError(e.message))}>↻ Refresh</button></div></div><div className="admin-return-summary">{['requested','approved','pickup_scheduled','received','rejected','exchanged','closed'].map(status=><article className="admin-kpi glass" key={status}><small>{title(status)}</small><b>{returnRequests.filter(item=>item.status===status).length}</b></article>)}</div>{returnRequests.length?returnRequests.map(item=>{const s=item.status;const actions=s==='requested'?[['approved','Approve'],['rejected','Reject'],['closed','Close']]:s==='approved'?[['pickup_scheduled','Schedule pickup'],['received','Mark received'],['rejected','Reject']]:s==='pickup_scheduled'?[['received','Mark received'],['closed','Close']]:s==='received'?[['exchanged','Mark exchanged'],['closed','Close']]:['rejected','exchanged','refunded'].includes(s)?[['closed','Close']]:[];return <article className="admin-return-card glass" key={item.id}><div className="admin-return-card-head"><div><span className="admin-order-id">{item.order?.order_number||'Order details unavailable'}</span><h4>{item.order?.customer_name||item.order?.email||'Customer'}</h4><p>{item.order?.email||'No email'}{item.order?.phone?' · '+item.order.phone:''}</p></div><div><span className={'admin-status-chip status-'+s}>{title(s)}</span><small>{new Date(item.created_at).toLocaleString('en-IN')}</small></div></div><div className="admin-return-meta"><span><b>Request:</b> {title(item.request_type)}</span><span><b>Reason:</b> {item.reason}</span><span><b>Order total:</b> {money(item.order?.grand_total||0)}</span><span><b>Payment:</b> {title(item.order?.payment_status||'pending')}</span></div>{item.details&&<p className="admin-return-details">{item.details}</p>}{item.resolution_note&&<p className="admin-return-details"><b>Previous update:</b> {item.resolution_note}</p>}{item.request_type==='refund'&&s==='received'&&<p className="admin-refund-warning">Item receipt is recorded. Complete the actual refund with the payment provider and only record a refunded state after verified provider confirmation. This dashboard does not initiate money transfers.</p>}{actions.length>0?<div className="admin-return-actions"><label>Resolution note<input value={returnNotes[item.id]??item.resolution_note??''} maxLength={2000} onChange={e=>setReturnNotes(old=>({...old,[item.id]:e.target.value}))} placeholder="Add an update for the customer (optional)"/></label><div>{actions.map(([status,label])=><button type="button" className={status==='rejected'?'btn admin-archive-button':'btn gold'} key={status} disabled={busy} onClick={()=>updateReturnRequest(item.id,status)}>{label}</button>)}</div></div>:<p className="admin-empty">This request is closed. Its history remains available here.</p>}</article>}):<div className="admin-empty-state"><h4>No return requests yet</h4><p>Customer return and exchange requests will appear here after they are submitted from an eligible delivered order.</p></div>}<p className="admin-module-note"><b>Refund integration note</b>Approval and return tracking are available. Actual UPI/card refunds require a configured payment gateway, server-side refund API and verified provider webhook; no payment is marked refunded by this manual review screen.</p></section>}
 {tab==='customers'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">CUSTOMER RELATIONSHIPS</span><h3>Customer directory</h3><p>Registered accounts and available contact details</p></div><span className="admin-count-label">{customers.length} customers</span></div><div className="admin-table-wrap"><table className="admin-data-table"><thead><tr><th>Customer</th><th>Email & phone</th><th>Date of birth</th><th>Gender</th><th>Interests</th><th>Location</th><th>Joined</th><th>Role</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td><b>{c.name||'Customer'}</b></td><td>{c.email||'—'}<small>{c.phone||'No phone provided'}</small></td><td>{c.date_of_birth||'Not shared'}</td><td>{c.gender||'Not shared'}</td><td>{Array.isArray(c.interests)&&c.personalization_consent?c.interests.join(', '):'Not opted in'}</td><td>{c.addresses?.length?c.addresses.map((a:any,i:number)=><small key={i}>{[a.recipient_name,a.line1,a.line2,a.city,a.state,a.postal_code,a.country].filter(Boolean).join(', ')}{a.is_default?' · Default':''}</small>):(c.location|| (c.location_shared?'Approx. location shared':'No address shared'))}</td><td>{c.created_at?new Date(c.created_at).toLocaleString('en-IN'):'—'}</td><td><span className="admin-status-chip">{c.role||'customer'}</span></td></tr>)}</tbody></table>{!customers.length&&<p className="admin-empty">No customer accounts found.</p>}</div></section>}
 {tab==='products'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">CATALOGUE MANAGEMENT</span><h3>Product catalogue</h3><p>Create, edit and manage your store listings</p></div><span className="admin-count-label">{filtered.length} products</span></div><div className="admin-toolbar"><input aria-label="Search products or SKU" className="admin-search" value={filter} onChange={e=>setFilter(e.target.value)} placeholder="Search by product name or SKU…"/><button className="btn gold" onClick={()=>{setForm(empty());setEditing(false);setTab('editor')}}>＋ Add product</button></div><div className="admin-list">{filtered.length?filtered.map(p=><article className="admin-product-row glass" key={p.id}><div className="admin-product-row-main"><b>{p.name}</b><small>{p.sku||p.slug}</small></div><div className="admin-product-meta"><strong>{money(p.price)}</strong><span>{p.stock_quantity} in stock</span></div><span className={'admin-status-chip status-'+p.availability_status}>{title(p.availability_status)}</span><div className="admin-row-actions"><button className="btn" onClick={()=>edit(p)}>Edit</button><button className="btn" onClick={()=>duplicateProduct(p)} disabled={busy}>Duplicate</button><button className="btn admin-archive-button" onClick={()=>moveProductToBin(p)}>Move to Bin</button></div></article>):<p className="admin-empty">No matching products found.</p>}</div></section>}
 {tab==='editor'&&<section><h3>{editing?'Edit product':'Add product'}</h3><form className="admin-product-form" onSubmit={save}><label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Slug<input value={form.slug} onChange={e=>setForm({...form,slug:e.target.value})}/></label><label>SKU<input value={form.sku} onChange={e=>setForm({...form,sku:e.target.value})}/></label><label>Barcode / EAN<input value={form.barcode||''} onChange={e=>setForm({...form,barcode:e.target.value})}/></label><label>Cost price ₹<input type="number" min="0" step=".01" value={form.cost_price??''} onChange={e=>setForm({...form,cost_price:e.target.value})}/></label><label>Category<select value={form.category_id||''} onChange={e=>setForm({...form,category_id:e.target.value})}><option value="">Uncategorised</option>{categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><label>Price ₹<input type="number" min="0" step=".01" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label><label>MRP ₹<input type="number" min="0" step=".01" value={form.compare_at_price} onChange={e=>setForm({...form,compare_at_price:e.target.value})}/></label><label>Stock<input type="number" min="0" value={form.stock_quantity} onChange={e=>setForm({...form,stock_quantity:e.target.value})}/></label><label>Listing<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></label><label>Availability<select value={form.availability_status} onChange={e=>setForm({...form,availability_status:e.target.value})}><option value="available">Available</option><option value="out_of_stock">Out of stock</option><option value="coming_soon">Available soon</option></select></label><label>Availability note<input value={form.availability_note} onChange={e=>setForm({...form,availability_note:e.target.value})}/></label><label>Low-stock threshold<input type="number" min="0" step="1" value={form.low_stock_threshold??5} onChange={e=>setForm({...form,low_stock_threshold:e.target.value})}/></label><label>Reserved stock<input type="number" min="0" step="1" value={form.reserved_stock??0} onChange={e=>setForm({...form,reserved_stock:e.target.value})}/></label><label>Schedule publishing<input type="datetime-local" value={form.scheduled_publish_at||''} onChange={e=>setForm({...form,scheduled_publish_at:e.target.value})}/></label><label>Sale starts<input type="datetime-local" value={form.sale_starts_at||''} onChange={e=>setForm({...form,sale_starts_at:e.target.value})}/></label><label>Sale ends<input type="datetime-local" value={form.sale_ends_at||''} onChange={e=>setForm({...form,sale_ends_at:e.target.value})}/></label><label className="admin-form-wide">Short description<input value={form.short_description} onChange={e=>setForm({...form,short_description:e.target.value})}/></label><label className="admin-form-wide">Product tags (comma separated)<input value={(form.tags||[]).join(', ')} onChange={e=>setForm({...form,tags:e.target.value.split(',').map((v:string)=>v.trim()).filter(Boolean)})}/></label><label className="admin-form-wide">Product video URLs, one per line<textarea rows={2} value={(form.video_urls||[]).join('\n')} onChange={e=>setForm({...form,video_urls:e.target.value.split('\n').map((v:string)=>v.trim()).filter(Boolean)})}/></label><div className="admin-checks admin-form-wide"><label><input type="checkbox" checked={!!form.is_featured} onChange={e=>setForm({...form,is_featured:e.target.checked})}/> Featured</label><label><input type="checkbox" checked={!!form.is_best_seller} onChange={e=>setForm({...form,is_best_seller:e.target.checked})}/> Best seller</label><label><input type="checkbox" checked={!!form.is_trending} onChange={e=>setForm({...form,is_trending:e.target.checked})}/> Trending</label><label><input type="checkbox" checked={!!form.is_new} onChange={e=>setForm({...form,is_new:e.target.checked})}/> New arrival</label><label><input type="checkbox" checked={form.is_visible!==false} onChange={e=>setForm({...form,is_visible:e.target.checked})}/> Visible on storefront</label></div><label className="admin-form-wide">Description<textarea rows={4} value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label className="admin-form-wide">Image URLs, one per line<textarea rows={3} value={(form.images||[]).join('\n')} onChange={e=>setForm({...form,images:e.target.value.split('\n').map((v:string)=>v.trim()).filter(Boolean)})}/></label><button className="btn gold" disabled={busy}>{busy?'Saving…':editing?'Save changes':'Create product'}</button></form></section>}
 {tab==='inventory'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">STOCK CONTROL</span><h3>Inventory & availability</h3><p>Adjust stock with a traceable movement record. Negative stock is blocked.</p></div><button className="btn" onClick={()=>loadInventory().catch((e:any)=>setError(e.message))}>↻ Refresh history</button></div><div className="admin-kpi-grid"><article className="admin-kpi"><small>Active products</small><b>{products.filter(p=>p.status==='active').length}</b></article><article className="admin-kpi"><small>Low stock</small><b>{products.filter(p=>p.status==='active'&&Number(p.stock_quantity)<=Number(p.low_stock_threshold??5)&&Number(p.stock_quantity)>0).length}</b></article><article className="admin-kpi"><small>Out of stock</small><b>{products.filter(p=>Number(p.stock_quantity)<=0||p.availability_status==='out_of_stock').length}</b></article></div><div className="admin-list">{products.map(p=><article className="admin-product-row glass" key={p.id}><div className="admin-product-row-main"><b>{p.name}</b><small>{p.sku||p.slug}</small></div><div className="admin-product-meta"><strong>{p.stock_quantity} units</strong><span className={'admin-status-chip status-'+p.availability_status}>{title(p.availability_status)}</span></div><div className="admin-row-actions"><input aria-label={'Stock adjustment for '+p.name} type="number" step="1" value={inventoryDelta[p.id]||''} placeholder="+10 / -2" onChange={e=>setInventoryDelta(old=>({...old,[p.id]:e.target.value}))} style={{width:110}}/><select aria-label={'Reason for '+p.name} value={inventoryReason[p.id]||'admin_adjustment'} onChange={e=>setInventoryReason(old=>({...old,[p.id]:e.target.value}))}><option value="admin_adjustment">Adjustment</option><option value="restock">Restock</option><option value="damaged">Damaged</option><option value="returned">Returned</option><option value="correction">Correction</option></select><button className="btn gold" disabled={busy} onClick={()=>adjustInventory(p)}>Update stock</button><button className="btn" onClick={()=>edit(p)}>Edit details</button></div></article>)}</div><div className="admin-section-heading"><div><h3>Recent stock movements</h3><p>Latest 100 recorded inventory changes</p></div></div>{inventoryMovements.length?<div className="admin-table-wrap"><table className="admin-data-table"><thead><tr><th>Product</th><th>Change</th><th>Reason</th><th>Date</th></tr></thead><tbody>{inventoryMovements.map(m=><tr key={m.id}><td>{m.products?.name||'Product'}</td><td><b>{Number(m.quantity_delta)>0?'+':''}{m.quantity_delta}</b></td><td>{title(m.reason)}</td><td>{new Date(m.created_at).toLocaleString('en-IN')}</td></tr>)}</tbody></table></div>:<p className="admin-empty">No stock movements recorded yet.</p>}</section>}
 {tab==='offers'&&<section><div className="admin-module-heading"><div><span className="eyebrow">PROMOTIONS</span><h3>Live sale offers</h3></div></div><p>Set sale price and MRP. Product pages calculate the discount from these values.</p>{products.filter(p=>p.status!=='archived').map(p=><article className="admin-product-row glass" key={p.id}><b>{p.name} · ₹{p.price} / MRP ₹{p.compare_at_price||'—'}</b><button className="btn gold" onClick={()=>edit(p)}>Edit offer</button></article>)}</section>}
 {tab==='notifications'&&<section><div className="admin-module-heading"><div><span className="eyebrow">CUSTOMER INTEREST</span><h3>Notify Me requests</h3></div><span className="admin-count">{requests.length} pending requests</span></div>{requests.length?requests.map(n=><article className="admin-product-row glass" key={n.id}><b>{products.find(p=>p.id===n.product_id)?.name||'Product'}</b><span>{n.email} · {new Date(n.created_at).toLocaleString('en-IN')}</span></article>):<p>No requests yet.</p>}<p className="muted-note">Requests are stored in Supabase. Automatic emails require an email provider integration.</p></section>}
 {tab==='shipping'&&<section className="admin-workspace"><div className="admin-section-heading"><div><span className="admin-section-kicker">FULFILMENT & TRACKING</span><h3>Shipping management</h3><p>Enter courier and tracking details, then update delivery milestones. Customer order pages read these shipment records.</p></div><button className="btn" onClick={()=>loadShipments().catch((e:any)=>setError(e.message))}>↻ Refresh</button></div>{shippingOrders.filter(o=>!['cancelled','returned','refunded'].includes(o.status)).map(o=><article className="admin-order-detail glass" key={o.id}><div className="admin-order-top"><div><span className="admin-order-id">{o.order_number}</span><h4>{o.customer_name||o.email||'Customer'}</h4><p>{o.email||''} · Order status: {title(o.status)}</p></div><span className="admin-status-chip">{o.shipment?title(o.shipment.status):'No shipment yet'}</span></div><div className="admin-product-form"><label>Courier / delivery partner<input value={shipmentForms[o.id]?.courier||''} onChange={e=>setShipmentForms(old=>({...old,[o.id]:{...old[o.id],courier:e.target.value}}))} placeholder="Courier name"/></label><label>Tracking / AWB number<input value={shipmentForms[o.id]?.tracking_number||''} onChange={e=>setShipmentForms(old=>({...old,[o.id]:{...old[o.id],tracking_number:e.target.value}}))} placeholder="Tracking number"/></label><label className="admin-form-wide">Tracking URL (HTTPS)<input type="url" value={shipmentForms[o.id]?.tracking_url||''} onChange={e=>setShipmentForms(old=>({...old,[o.id]:{...old[o.id],tracking_url:e.target.value}}))} placeholder="https://courier.example/track/..."/></label><label>Shipment status<select value={shipmentForms[o.id]?.status||'pending'} onChange={e=>setShipmentForms(old=>({...old,[o.id]:{...old[o.id],status:e.target.value}}))}>{['pending','picked_up','in_transit','out_for_delivery','delivered','exception','returned'].map(s=><option key={s} value={s}>{title(s)}</option>)}</select></label><label>Customer update note<input value={shipmentForms[o.id]?.note||''} onChange={e=>setShipmentForms(old=>({...old,[o.id]:{...old[o.id],note:e.target.value}}))} placeholder="Optional delivery update"/></label><button className="btn gold" disabled={busy} onClick={()=>saveShipment(o.id)}>Save shipment</button></div></article>)}{!shippingOrders.length&&<p className="admin-empty">No orders available for fulfilment yet.</p>}<p className="admin-module-note"><b>Manual tracking only</b>Courier API booking, live scan updates, shipping labels and automatic delivery notifications require an external courier account/API credentials. This screen stores tracking information entered by an administrator.</p></section>}
 {tab==='reviews'&&<AdminReviewWorkspace token={token}/>}
 {Object.prototype.hasOwnProperty.call(adminModules,tab)&&tab!=='reviews'&&tab!=='returns'&&tab!=='shipping'&&<AdminModuleWorkspace module={tab} token={token}/>}
 <div className="admin-signout-bottom"><div className="admin-export-heading"><b>Download your data</b><small>Choose a spreadsheet format before exporting. CSV opens in Google Sheets.</small><label className="admin-export-format">Export format<select value={exportFormat} onChange={e=>setExportFormat(e.target.value)} aria-label="Choose data export format"><option value="xlsx">Excel spreadsheet (.xlsx)</option><option value="csv">Google Sheets / CSV (.csv)</option><option value="pdf">PDF report (.pdf)</option></select></label></div><div className="admin-row-actions"><button className="btn gold" onClick={()=>exportData('all')} disabled={!!exportBusy}>{exportBusy==='all'?'Preparing…':'↓ Full data export'}</button><button className="btn" onClick={()=>exportData('customers')} disabled={!!exportBusy}>Customers</button><button className="btn" onClick={()=>exportData('products')} disabled={!!exportBusy}>Products</button><button className="btn" onClick={()=>exportData('orders')} disabled={!!exportBusy}>Orders</button><button className="btn" onClick={async()=>{await supabase?.auth.signOut();location.href="/admin/login"}}>↪ Sign out</button></div></div></section>
}