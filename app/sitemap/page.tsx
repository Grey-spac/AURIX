import Link from 'next/link';
import {StoreShell} from '@/components/store-shell';
import {navGroups} from '@/lib/pages';
const extra=[['Home','/'],['All Products','/products'],['Shop by Category','/categories'],['Wishlist','/wishlist'],['Cart','/cart'],['My Account','/account'],['Contact','/contact'],['Privacy Policy','/privacy-policy'],['Terms & Conditions','/terms-and-conditions']];
export default function SitemapPage(){
 const groups=[{label:'Quick links',links:extra},...navGroups];
 return <StoreShell><main className="aurix-sitemap glass">
  <span className="eyebrow">✦ EXPLORE AURIX</span><h1>Website sitemap</h1><p>Find the right place in the AURIX store, customer care and information centre.</p>
  <div className="aurix-sitemap-grid">{groups.map(group=><section className="aurix-sitemap-group" key={group.label}><h2>{group.label}</h2>{group.links.map(([label,url])=><Link href={url} key={url}>{label}<span>→</span></Link>)}</section>)}</div>
  <p className="sitemap-xml-note">For search engines and website crawlers, the machine-readable sitemap is available at <a href="/sitemap.xml">sitemap.xml</a> and crawl rules at <a href="/robots.txt">robots.txt</a>.</p>
 </main></StoreShell>;
}
