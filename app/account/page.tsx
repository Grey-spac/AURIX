'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { StoreShell } from '@/components/store-shell';
import { useState } from 'react';

const sections = [
  { title: 'Edit profile', description: 'Update your name and contact details.', href: '/account/profile', icon: '♙' },
  { title: 'Orders', description: 'Track purchases and view invoices.', href: '/account/orders', icon: '▤' },
  { title: 'Addresses', description: 'Manage delivery addresses.', href: '/account/addresses', icon: '⌖' },
  { title: 'Notifications', description: 'See order updates and store messages.', href: '/account/notifications', icon: '♧' },
  { title: 'Wishlist', description: 'View products you have saved.', href: '/account/wishlist', icon: '♡' },
];

export default function AccountPage() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function logout() {
    if (busy) return;
    setBusy(true);
    setError('');
    const { error } = await supabase?.auth.signOut() || { error: null };
    if (error) {
      setError('Unable to sign out. Please try again.');
      setBusy(false);
      return;
    }
    router.replace('/login');
    router.refresh();
  }

  return <StoreShell><main className="page-shell account-page-shell">
    <section className="content-panel glass aurix-account-hub">
      <header className="account-heading"><div><span className="eyebrow">✦ CUSTOMER SPACE</span><h2>My account</h2><p>Choose a section to manage your AURIX account.</p></div></header>
      <nav className="aurix-account-hub-links" aria-label="Account sections">
        {sections.map((item) => <Link href={item.href} key={item.href}><span className="aurix-account-hub-icon" aria-hidden="true">{item.icon}</span><span className="aurix-account-hub-copy"><b>{item.title}</b><small>{item.description}</small></span><span className="aurix-account-hub-arrow" aria-hidden="true">→</span></Link>)}
      </nav>
      <section className="aurix-account-extra-card security">
        <div><b>Account security</b><small>Sign out securely from this device.</small></div>
        <button className="btn aurix-account-signout" type="button" disabled={busy} onClick={logout}>{busy ? 'Signing out…' : '↪ Sign out'}</button>
      </section>
      {error && <p role="alert" className="account-feedback">{error}</p>}
    </section>
  </main></StoreShell>;
}
