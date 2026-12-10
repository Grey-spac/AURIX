import { StoreShell } from '@/components/store-shell';
import { CustomerOrders } from '@/components/customer-orders';
export const metadata = { title: 'My Orders | AURIX', description: 'Track your AURIX purchases and invoices.' };
export default function AccountOrdersPage() { return <StoreShell><main className="page-shell account-page-shell"><CustomerOrders /></main></StoreShell>; }
