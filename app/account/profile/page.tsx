import { StoreShell } from '@/components/store-shell';
import { CustomerAccount } from '@/components/customer-account';
import Link from 'next/link';
export const metadata = { title: 'Edit Profile | AURIX', description: 'Update your AURIX profile details.' };
export default function AccountProfilePage() { return <StoreShell><main className="page-shell account-page-shell"><div className="aurix-account-back"><Link href="/account">← My account</Link></div><CustomerAccount /></main></StoreShell>; }
