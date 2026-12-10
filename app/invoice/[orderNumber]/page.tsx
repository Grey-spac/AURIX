import {StoreShell} from '@/components/store-shell';
import {InvoiceView} from '@/components/invoice-view';
export default async function InvoicePage({params}:{params:Promise<{orderNumber:string}>}){const {orderNumber}=await params;return <StoreShell><InvoiceView orderNumber={orderNumber}/></StoreShell>}
