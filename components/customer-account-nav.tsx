'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from './customer-account-nav.module.css';
const links=[['Edit profile','/account'],['Orders','/account/orders'],['Addresses','/account/addresses'],['Notifications','/account/notifications'],['Wishlist','/account/wishlist']];
export function CustomerAccountNav(){
 const path=usePathname();
 return <nav className={styles.nav} aria-label="Account sections">{links.map(([label,href])=><Link key={href} href={href} aria-current={(path===href||(href==='/account'&&path==='/account/profile'))?'page':undefined}>{label}<span aria-hidden="true">→</span></Link>)}</nav>;
}
