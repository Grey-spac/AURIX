'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import {resolveImageSrc,AURIX_ICON_SRC} from '@/lib/media';

type Product = {
  id: string;
  name: string;
  slug: string;
  price: number;
  compare_at_price?: number | null;
  stock_quantity?: number | null;
  availability_status?: string | null;
  images?: unknown;
  short_description?: string | null;
  category?: { name?: string } | null;
};
type SavedItem = { product_id: string; product: Product };
const money = (n: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 0,
}).format(n || 0);

export function WishlistPage() {
  const [items, setItems] = useState<SavedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState('');

  async function loadWishlist() {
    const { data } = await supabase?.auth.getSession() || { data: { session: null } };
    if (!data.session) {
      window.location.replace('/login?next=%2Faccount%2Fwishlist');
      return;
    }
    const response = await fetch('/api/account/wishlist', {
      headers: { Authorization: `Bearer ${data.session.access_token}` },
      cache: 'no-store',
    });
    const payload = await response.json();
    if (!response.ok) throw new Error(payload.error || 'Unable to load wishlist.');
    setItems(payload.items || []);
  }

  useEffect(() => {
    let active = true;
    (async () => {
      try { await loadWishlist(); }
      catch (error: any) { if (active) setNotice(error.message || 'Unable to load wishlist.'); }
      finally { if (active) setLoading(false); }
    })();
    const { data } = supabase?.auth.onAuthStateChange(() => {
      if (active) {
        setLoading(true);
        void loadWishlist().catch((error: any) => setNotice(error.message || 'Unable to load wishlist.'))
          .finally(() => { if (active) setLoading(false); });
      }
    }) || { data: { subscription: null } };
    return () => { active = false; data.subscription?.unsubscribe(); };
  }, []);

  const saved = useMemo(() => items.filter((item) => item.product), [items]);

  async function remove(item: SavedItem) {
    setBusyId(item.product_id);
    try {
      const { data } = await supabase?.auth.getSession() || { data: { session: null } };
      if (!data.session) throw new Error('Please sign in to manage your wishlist.');
      const response = await fetch('/api/account/wishlist', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ product_id: item.product_id }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || 'Unable to remove item.');
      setItems((current) => current.filter((row) => row.product_id !== item.product_id));
      window.dispatchEvent(new CustomEvent('aurix-wishlist-updated', {
        detail: { productIds: items.filter((row) => row.product_id !== item.product_id).map((row) => row.product_id) },
      }));
      setNotice('Removed from your wishlist');
    } catch (error: any) { setNotice(error.message || 'Unable to remove item.'); }
    finally { setBusyId(''); window.setTimeout(() => setNotice(''), 2600); }
  }

  function addToCart(product: Product) {
    const key = 'aurix-cart-v1';
    let rows: any[] = [];
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '[]');
      rows = Array.isArray(stored) ? stored.filter((row) =>
        row && typeof row.slug === 'string' && typeof row.name === 'string' &&
        Number.isFinite(Number(row.price)) && Number(row.price) >= 0 &&
        Number.isInteger(Number(row.quantity)) && Number(row.quantity) > 0
      ) : [];
    } catch { rows = []; }
    const stock = Number(product.stock_quantity ?? 0);
    if (product.availability_status === 'out_of_stock' || product.availability_status === 'coming_soon' || stock < 1) {
      setNotice('This product is currently unavailable.');
      window.setTimeout(() => setNotice(''), 2600);
      return;
    }
    const image = Array.isArray(product.images) ? product.images[0] : '';
    const imageUrl = resolveImageSrc(image);
    const found = rows.find((row) => row.slug === product.slug && !row.variant_id && !row.variant);
    if (found) {
      if (Number(found.quantity) >= Math.min(20, stock)) {
        setNotice('Maximum available quantity reached for this product.');
        window.setTimeout(() => setNotice(''), 2600);
        return;
      }
      found.quantity = Math.min(20, stock, Number(found.quantity) + 1);
    } else {
      rows.push({ slug: product.slug, name: product.name, price: Number(product.price || 0), quantity: 1, image: imageUrl, product_id: product.id });
    }
    localStorage.setItem(key, JSON.stringify(rows));
    window.dispatchEvent(new CustomEvent('aurix-cart-updated', { detail: rows }));
    setNotice(product.name + ' added to your cart');
    window.setTimeout(() => setNotice(''), 2600);
  }

  return <section className="wishlist-page glass">
    <div className="aurix-account-back"><Link href="/account">← My account</Link></div>
    <div className="wishlist-heading">
      <div><span className="eyebrow">✦ YOUR AURIX SAVED EDIT</span><h2>Your Wishlist</h2>
        <p>Your saved products are securely linked to your AURIX account.</p></div>
      <span className="wishlist-count">{saved.length} {saved.length === 1 ? 'item' : 'items'}</span>
    </div>
    {loading ? <div className="wishlist-empty"><h3>Loading your wishlist…</h3></div> :
      saved.length === 0 ? <div className="wishlist-empty"><div className="wishlist-empty-icon">♡</div>
        <h3>Your wishlist is waiting for favourites</h3><p>Sign in and tap the heart on any product to save it across devices.</p>
        <Link className="btn gold" href="/products">Explore products →</Link></div> :
      <div className="wishlist-grid">{saved.map((item) => {
        const product = item.product;
        const image = Array.isArray(product.images) ? product.images[0] : '';
        const imageUrl = typeof image === 'string' ? image : (image as any)?.url || (image as any)?.image_url || '';
        return <article className="wishlist-item glass" key={item.product_id}>
          <Link className="wishlist-item-image" href={'/product/' + product.slug}>
            {imageUrl ? <img src={imageUrl} alt={product.name} onError={e=>{e.currentTarget.onerror=null;e.currentTarget.src=AURIX_ICON_SRC;}} /> : <span>♡</span>}
          </Link>
          <div className="wishlist-item-info">
            <span className="product-category">{product.category?.name || 'AURIX selection'}</span>
            <Link href={'/product/' + product.slug} className="wishlist-item-name">{product.name}</Link>
            {product.short_description && <p>{product.short_description}</p>}
            <b className="wishlist-item-price">{money(Number(product.price || 0))}</b>
            <div className="wishlist-item-actions">
              <button className="btn gold" disabled={product.availability_status === 'out_of_stock' || product.availability_status === 'coming_soon' || Number(product.stock_quantity ?? 0) < 1} onClick={() => addToCart(product)}>{product.availability_status === 'coming_soon' ? 'Coming soon' : Number(product.stock_quantity ?? 0) < 1 ? 'Out of stock' : 'Add to cart'}</button>
              <button className="wishlist-remove" disabled={busyId === item.product_id} onClick={() => remove(item)}>
                {busyId === item.product_id ? 'Removing…' : 'Remove'}
              </button>
            </div>
          </div>
        </article>;
      })}</div>}
    {notice && <div className="wishlist-toast" role="status"><span>✓</span>{notice}</div>}
  </section>;
}
