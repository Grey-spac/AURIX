import { StoreShell } from '@/components/store-shell';
import { CustomerNotifications } from '@/components/customer-notifications';

export const metadata = { title: 'Notifications | AURIX', description: 'Your AURIX account notifications and order updates.' };

export default function AccountNotificationsPage() {
  return <StoreShell><CustomerNotifications /></StoreShell>;
}
