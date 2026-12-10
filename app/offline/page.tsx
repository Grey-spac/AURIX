'use client';

import Link from 'next/link';

export default function OfflinePage(){
 return <main className="aurix-offline-screen">
  <section className="aurix-offline-card glass" aria-labelledby="offline-title">
   <Link href="/" aria-label="AURIX home"><img src="/brand/aurix-logo.png" alt="AURIX" /></Link>
   <span className="eyebrow">✦ AURIX · CONNECTION STATUS</span>
   <div className="aurix-offline-icon" aria-hidden="true">⌁</div>
   <p className="aurix-offline-kicker">YOU ARE CURRENTLY OFFLINE</p>
   <h1 id="offline-title">A little pause in connection.</h1>
   <p className="aurix-offline-copy">Please reconnect to the internet and try again. Your AURIX store will be ready when your connection returns.</p>
   <div className="aurix-offline-actions"><button type="button" className="btn gold" onClick={()=>window.location.reload()}>Try again ↻</button><Link href="/" className="btn">Return to AURIX</Link></div>
  </section>
 </main>;
}
