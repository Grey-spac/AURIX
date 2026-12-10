import Link from 'next/link';
import type { Metadata } from 'next';
import {getPageInfo,isKnownPageSlug} from '@/lib/pages';
import {notFound} from 'next/navigation';
import {StoreShell} from '@/components/store-shell';
import {PageActions} from '@/components/page-actions';
import {PageContent} from '@/components/page-content';
import {AuthForm} from '@/components/auth-form';
import {CustomerAccount} from '@/components/customer-account';
import {CustomerAddressBook} from '@/components/customer-address-book';
import {CustomerOrders} from '@/components/customer-orders';
import {CustomerInvoice} from '@/components/customer-invoice';
import {AdminGuard} from '@/components/admin-guard';
import {AdminDashboard} from '@/components/admin-dashboard';
import {ThankYou} from '@/components/thank-you';
import {WishlistPage} from '@/components/wishlist-page';
import {ContactForm} from '@/components/contact-form';
import {CategoryProducts} from '@/components/category-products';
import {StoreProductListing} from '@/components/store-product-listing';
import {SearchResults} from '@/components/search-results';
export const dynamicParams = true;

export async function generateMetadata({params}:{params:Promise<{slug:string[]}>}):Promise<Metadata>{
 const {slug}=await params;
 if(!isKnownPageSlug(slug))return {title:'Page not found | AURIX',robots:{index:false,follow:false}};
 const info=getPageInfo(slug);
 const privateSections=new Set(['account','admin','cart','checkout','invoice','wishlist','callback','thank-you','login','register','forgot-password','reset-password']);
 const isPrivate=privateSections.has(slug[0]);
 return {
  title:info.title,
  description:info.description,
  alternates:{canonical:'/'+slug.map(encodeURIComponent).join('/')},
  ...(isPrivate?{robots:{index:false,follow:false}}:{})
 };
}
export default async function DynamicPage({params}:{params:Promise<{slug:string[]}>}){
 const {slug}=await params; if(!isKnownPageSlug(slug)) notFound(); const info=getPageInfo(slug); const admin=slug[0]==='admin';
 const cards=admin?[
 ['Products','/admin/products','Manage catalogue, variants and product media'],['Categories','/admin/categories','Organise the storefront taxonomy'],['Orders','/admin/orders','Review and update customer orders'],['Customers','/admin/customers','Customer profiles and account support'],['Inventory','/admin/inventory','Stock levels and low-stock items'],['Discounts','/admin/discounts','Coupons and promotional rules'],['Reviews','/admin/reviews','Moderate product reviews'],['Returns','/admin/returns','Manage return and refund requests'],['Payments','/admin/payments','Payment records and reconciliation'],['Shipping','/admin/shipping','Shipping methods and fulfilment'],['Banners','/admin/banners','Homepage and campaign creatives'],['Blog','/admin/blog','Editorial content and approvals'],['SEO','/admin/seo','Metadata, redirects and structured data'],['Analytics','/admin/analytics','Store performance and reports'],['Roles','/admin/roles','Admin roles and permissions'],['Settings','/admin/settings','Store configuration and preferences']]:[
 ['Shop All','/shop','Browse the full AURIX edit'],['New Arrivals','/new-arrivals','Fresh discoveries just landed'],['Best Sellers','/best-sellers','Customer favourites'],['Trending','/trending','Popular products right now'],['Deals & Offers','/deals','Shop limited-time offers'],['Brands','/brands','Explore labels and makers']];
 const isCatalogPage=slug.length===1&&['shop','products','categories','new-arrivals','best-sellers','trending','deals','brands','featured','search'].includes(slug[0]); const isContentPage=['about','our-story','our-mission','shipping-policy','shipping-information','return-refund-policy','cancellation-policy','payment-policy','warranty','faq','help','privacy-policy','terms-and-conditions','terms-of-service','cookie-policy','grievance-redressal','disclaimer'].includes(slug.join('/')); const isOrdersPage=slug.join('/')==='account/orders'; const isOrderInvoicePage=slug[0]==='account'&&slug[1]==='orders'&&slug.length===3; const isWishlist=slug.join('/')==='wishlist'||slug.join('/')==='account/wishlist'; const isAddressesPage=slug.join('/')==='account/addresses'; const isAdminLogin=slug.join('/')==='admin/login'; const isThankYou=slug.join('/')==='thank-you'; const isLegal=info.group==='Legal'; const isAccount=info.group==='Account'; const isCheckout=info.group==='Checkout'&&!isThankYou; const isSupport=info.group==='Support';
 return <StoreShell>{slug[0]!=='account'&&<div className={"page-hero glass "+(slug.join('/')==='login'?'auth-page-hero':isOrderInvoicePage?'order-detail-page-hero':'')}><div><span className="eyebrow">✦ {info.eyebrow}</span><h1>{info.title}</h1><p>{info.description}</p><div className="breadcrumbs"><Link href="/">Home</Link><span> / </span><span>{info.title}</span></div></div><div className="page-hero-mark"><img src="/brand/aurix-logo.png" alt="AURIX"/></div></div>}
 {slug.join('/')==='contact'?<section className="contact-panel glass"><div className="contact-intro"><span className="eyebrow">✦ WE’RE HERE TO HELP</span><h2>Let’s talk <em>AURIX.</em></h2><p>For product questions, order support and general enquiries, reach the AURIX team through any of these channels.</p></div><div className="contact-card-grid"><a className="contact-method glass" href="mailto:rishabhgoko@gmail.com"><span className="contact-icon"><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7"/><path d="m4 7 8 6 8-6" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg></span><span><b>Email support</b><small>Send product or order questions</small><strong>rishabhgoko@gmail.com</strong></span></a><a className="contact-method glass" href="https://wa.me/917311176537" target="_blank" rel="noreferrer"><span className="contact-icon whatsapp"><svg viewBox="0 0 24 24"><path d="M20 11.6a8.1 8.1 0 0 1-11.9 7.1L4 20l1.3-4A8.1 8.1 0 1 1 20 11.6Z" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M9 8.5c.5 2.8 2.1 4.4 4.9 5.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span><span><b>WhatsApp support</b><small>Chat with the store team</small><strong>+91 73111 76537</strong></span></a><a className="contact-method glass" href="https://wa.me/917311170851" target="_blank" rel="noreferrer"><span className="contact-icon whatsapp"><svg viewBox="0 0 24 24"><path d="M20 11.6a8.1 8.1 0 0 1-11.9 7.1L4 20l1.3-4A8.1 8.1 0 1 1 20 11.6Z" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M9 8.5c.5 2.8 2.1 4.4 4.9 5.1" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg></span><span><b>Alternate WhatsApp</b><small>Additional customer support line</small><strong>+91 73111 70851</strong></span></a><div className="contact-method glass address-card"><span className="contact-icon"><svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" fill="none" stroke="currentColor" strokeWidth="1.7"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.7"/></svg></span><span><b>Business address</b><small>Rishabh Web & Digital Operations</small><strong>OLD 1115, NEW 269, Masiha Ganj, Sipri Bazar, Jhansi, Uttar Pradesh 284003, India.</strong></span></div></div><ContactForm/><div className="contact-footer"><span>✦ Thoughtful finds, helpful support.</span><a className="btn gold" href="https://www.instagram.com/z___grey/" target="_blank" rel="noreferrer">Instagram <span>↗</span></a></div></section>:isContentPage?<PageContent slug={slug.join('/')} title={info.title}/>:null}
 {slug.join('/')==='search'?<SearchResults/>:null}{slug.length===1&&['shop','products','categories','new-arrivals','best-sellers','trending','deals','brands','featured'].includes(slug[0])?<StoreProductListing mode={slug[0]==='featured'?'best-sellers':slug[0]}/>:null}{slug[0]==='category'&&slug[1]?<CategoryProducts slug={slug[1]}/>:null}{isOrdersPage?<CustomerOrders/>:null}{isOrderInvoicePage?<CustomerInvoice orderId={slug[2]}/>:null}{isWishlist?<WishlistPage/>:null}{isAddressesPage?<CustomerAddressBook/>:null}{isThankYou?<ThankYou/>:null}{isAdminLogin?<section className="content-panel glass"><h2>Administrator access</h2><p>Sign in with an account assigned the admin role in Supabase.</p><AuthForm mode="admin"/></section>:null}{slug.join('/')==='admin'?<AdminGuard><AdminDashboard/></AdminGuard>:null}{isAccount&&!isOrdersPage&&!isOrderInvoicePage&&!isAddressesPage&&!isWishlist?(slug.join('/')==='account'?<CustomerAccount/>:<section className="content-panel glass auth-panel">{slug.join('/')==='register'?<><h2>Create your AURIX account</h2><p>Set up your profile and delivery details for faster checkout.</p><AuthForm mode="register"/></>:slug.join('/')==='forgot-password'?<><h2>Reset your password</h2><p>We’ll email you a secure link to get back into your account.</p><AuthForm mode="forgot"/></>:slug.join('/')==='reset-password'?<><h2>Choose a new password</h2><p>Set a new password for your AURIX account.</p><AuthForm mode="reset"/></>:slug.join('/')==='admin/login'?<><h2>Administrator access</h2><p>Sign in with an account that has the server-assigned admin role.</p><AuthForm mode="admin"/></>:<><h2>Welcome back</h2><p>Sign in to manage your account and orders.</p><AuthForm/></>}</section>):null}{isCheckout?<section className="content-panel glass"><h2>Your order</h2><PageActions mode="checkout"/></section>:null}
 {isSupport&&!['faq','help','shipping-policy','shipping-information','return-refund-policy','warranty'].includes(slug.join('/'))?<section className="content-panel glass"><h2>How can we help?</h2><div className="form-grid"><label>Order number<input placeholder="e.g. AX-100024"/></label><label>Email address<input type="email" placeholder="you@example.com"/></label><label className="wide">How can we help?<textarea placeholder="Tell us a little more..."/></label></div><button className="btn gold" type="button">Submit request →</button><p className="muted-note">Connect this form to your support inbox or Supabase Edge Function before accepting live requests.</p></section>:null}
 {!isLegal&&!isAccount&&!isCheckout&&!isSupport&&!isAdminLogin&&!isThankYou&&!isCatalogPage&&!isContentPage&&slug.join('/')!=='contact'&&slug.join('/')!=='admin'&&slug[0]!=='category'&&(
  <>
   {admin?<AdminGuard><>
    <div className="listing-toolbar glass"><div><b>Store management</b><small>Quick access to your store operations</small></div><PageActions mode="listing"/></div>
    <div className="link-card-grid">{cards.map(([name,url,desc])=><Link href={url} className="link-card glass" key={url}><span className="link-card-icon">✧</span><b>{name}</b><p>{desc}</p><span className="link-arrow">Explore →</span></Link>)}</div>
   </></AdminGuard>:<>
    <div className="listing-toolbar glass"><div><b>Explore the AURIX edit</b><small>Curated collections and useful shortcuts</small></div><PageActions mode="listing"/></div>
    <div className="link-card-grid">{cards.map(([name,url,desc])=><Link href={url} className="link-card glass" key={url}><span className="link-card-icon">✧</span><b>{name}</b><p>{desc}</p><span className="link-arrow">Explore →</span></Link>)}</div>
   </>}
  </>
 )}
 {slug[0]!=='account'&&<section className="bottom-cta glass"><div><span className="eyebrow">✦ THE AURIX EXPERIENCE</span><h2>Find a little more <em>meaning.</em></h2><p>Discover thoughtful finds for your everyday.</p></div><Link className="btn gold" href="/shop">Explore the store →</Link></section>}
 </StoreShell>;
}
