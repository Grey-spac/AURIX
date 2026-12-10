import {StoreShell} from '@/components/store-shell';
import {CheckoutForm} from '@/components/checkout-form';
export const metadata={title:'Checkout | AURIX',description:'Enter your delivery details and review your AURIX order.'};
export default function CheckoutPage(){return <StoreShell><CheckoutForm/></StoreShell>}
