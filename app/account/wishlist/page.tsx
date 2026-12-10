import { StoreShell } from '@/components/store-shell';
import { WishlistPage } from '@/components/wishlist-page';
export const metadata = { title: 'My Wishlist | AURIX', description: 'Your saved AURIX products.' };
export default function AccountWishlistPage() { return <StoreShell><main className="page-shell account-page-shell"><WishlistPage /></main></StoreShell>; }
