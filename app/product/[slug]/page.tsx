import {StoreShell} from '@/components/store-shell';
import {ProductDetail} from '@/components/product-detail';
export async function generateMetadata({params}:{params:Promise<{slug:string}>}){const {slug}=await params;return {title:`${slug.replace(/-/g,' ')} | AURIX`,description:'Product details, pricing and availability at AURIX.'};}
export default function ProductPage(){return <StoreShell><ProductDetail/></StoreShell>}
