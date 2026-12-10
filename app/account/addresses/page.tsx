import { StoreShell } from '@/components/store-shell';
import { CustomerAddressBook } from '@/components/customer-address-book';
export const metadata = { title: 'Saved Addresses | AURIX', description: 'Manage your AURIX delivery addresses.' };
export default function AccountAddressesPage() { return <StoreShell><main className="page-shell account-page-shell"><CustomerAddressBook /></main></StoreShell>; }
