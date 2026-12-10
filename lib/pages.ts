export type PageInfo = { title: string; eyebrow: string; description: string; group: string };
const entries: Record<string, PageInfo> = {
  shop:{title:'Shop All',eyebrow:'THE AURIX EDIT',description:'Explore considered finds across style, technology, home and everyday essentials.',group:'Shopping'},
  products:{title:'All Products',eyebrow:'THE COLLECTION',description:'Browse the complete AURIX collection and discover something extraordinary.',group:'Shopping'},
  categories:{title:'Shop by Category',eyebrow:'EXPLORE',description:'Find your next favourite across our curated categories.',group:'Shopping'},
  'new-arrivals':{title:'New Arrivals',eyebrow:'JUST LANDED',description:'Fresh discoveries, thoughtfully selected for you.',group:'Shopping'},
  'best-sellers':{title:'Best Sellers',eyebrow:'CUSTOMER FAVOURITES',description:'The pieces customers return to again and again.',group:'Shopping'},
  trending:{title:'Trending Products',eyebrow:'IN THE SPOTLIGHT',description:'What everyone is discovering right now.',group:'Shopping'},
  featured:{title:'Featured Products',eyebrow:'AURIX SELECTS',description:'Standout finds chosen by the AURIX team.',group:'Shopping'},
  deals:{title:'Deals & Offers',eyebrow:'GOOD THINGS, BETTER PRICES',description:'Limited-time offers on selected favourites.',group:'Shopping'},
  'flash-sale':{title:'Flash Sale',eyebrow:'LIMITED TIME',description:'Discover time-sensitive offers while they last.',group:'Shopping'},
  brands:{title:'Our Brands',eyebrow:'BRAND DIRECTORY',description:'Discover the labels and makers behind the collection.',group:'Shopping'},
  search:{title:'Search AURIX',eyebrow:'FIND YOUR FAVOURITE',description:'Search products, categories and brands.',group:'Shopping'},
  compare:{title:'Compare Products',eyebrow:'CHOOSE WITH CONFIDENCE',description:'Compare product details side by side.',group:'Shopping'},
  'recently-viewed':{title:'Recently Viewed',eyebrow:'PICK UP WHERE YOU LEFT OFF',description:'Products you have recently explored.',group:'Shopping'},
  cart:{title:'Your Shopping Bag',eyebrow:'YOUR AURIX EDIT',description:'Review your selections before checkout.',group:'Checkout'},
  wishlist:{title:'Your Wishlist',eyebrow:'SAVED FOR LATER',description:'Keep the things you love in one place.',group:'Checkout'},
  checkout:{title:'Checkout',eyebrow:'ALMOST YOURS',description:'A few more details and your order will be on its way.',group:'Checkout'},
  'order-confirmation':{title:'Order Confirmation',eyebrow:'THANK YOU',description:'Your order summary and next steps will appear here.',group:'Checkout'},
  'thank-you':{title:'Thank You',eyebrow:'ORDER RECEIVED',description:'Your AURIX order request has been received.',group:'Checkout'},
  'track-order':{title:'Track Your Order',eyebrow:'DELIVERY UPDATES',description:'Enter your order number to view the latest delivery status.',group:'Support'},
  login:{title:'Welcome Back',eyebrow:'YOUR AURIX ACCOUNT',description:'Sign in to view orders, manage your profile and save favourites.',group:'Account'},
  register:{title:'Create Your Account',eyebrow:'JOIN AURIX',description:'Create an account for a more personal shopping experience.',group:'Account'},
  'forgot-password':{title:'Reset Your Password',eyebrow:'ACCOUNT ACCESS',description:'We will help you get back into your account.',group:'Account'},
  'reset-password':{title:'Choose a New Password',eyebrow:'SECURE YOUR ACCOUNT',description:'Create a new password for your AURIX account.',group:'Account'},
  account:{title:'My Account',eyebrow:'YOUR SPACE',description:'Manage your profile, orders, addresses and preferences.',group:'Account'},
  about:{title:'About AURIX',eyebrow:'OUR WORLD',description:'Thoughtful finds for your everyday, with a little more meaning.',group:'Discover'},
  'our-story':{title:'Our Story',eyebrow:'THE AURIX JOURNEY',description:'A little more meaning in the things we choose every day.',group:'Discover'},
  'our-mission':{title:'Our Mission',eyebrow:'WHAT WE BELIEVE',description:'Make space for the extraordinary in everyday life.',group:'Discover'},
  contact:{title:'Contact Us',eyebrow:'WE ARE HERE TO HELP',description:'Questions, feedback or just want to say hello? We would love to hear from you.',group:'Discover'},
  faq:{title:'Frequently Asked Questions',eyebrow:'QUICK ANSWERS',description:'Find answers to common questions about shopping with AURIX.',group:'Support'},
  reviews:{title:'Customer Reviews',eyebrow:'KIND WORDS',description:'See what customers are saying about their AURIX experience.',group:'Discover'},
  help:{title:'Help Centre',eyebrow:'HOW CAN WE HELP?',description:'Find helpful information and support for your order.',group:'Support'},
  support:{title:'Customer Support',eyebrow:'HERE FOR YOU',description:'Our support team is ready to help with your questions.',group:'Support'},
  'shipping-policy':{title:'Shipping Policy',eyebrow:'DELIVERY DETAILS',description:'Delivery serviceability, shipping charges and estimated timelines.',group:'Support'},
  'shipping-information':{title:'Shipping Information',eyebrow:'DELIVERY, MADE SIMPLE',description:'Learn about delivery options, timelines and shipping charges.',group:'Support'},
  'return-refund-policy':{title:'Returns & Refunds',eyebrow:'SHOP WITH CONFIDENCE',description:'How to request a return, exchange or refund for an eligible order.',group:'Support'},
  'return-policy':{title:'Returns & Refunds',eyebrow:'SHOP WITH CONFIDENCE',description:'Understand our returns, refunds and exchange process.',group:'Support'},
  'cancellation-policy':{title:'Order Cancellation Policy',eyebrow:'ORDER CHANGES',description:'How to request cancellation before an order is dispatched.',group:'Support'},
  'payment-policy':{title:'Payment Policy',eyebrow:'PAYMENT INFORMATION',description:'Payment preferences, order verification and safe payment guidance.',group:'Support'},
  warranty:{title:'Warranty Information',eyebrow:'PRODUCT CARE',description:'Information about product coverage and warranty support.',group:'Support'},
  blog:{title:'The AURIX Journal',eyebrow:'IDEAS & INSPIRATION',description:'Stories, useful guides and fresh perspectives from AURIX.',group:'Journal'},
  'buying-guides':{title:'Buying Guides',eyebrow:'CHOOSE WELL',description:'Helpful advice to make your next choice with confidence.',group:'Journal'},
  comparisons:{title:'Product Comparisons',eyebrow:'SIDE BY SIDE',description:'Explore product differences and find the right fit.',group:'Journal'},
  guides:{title:'How-to Guides',eyebrow:'LEARN SOMETHING NEW',description:'Practical tips and ideas for getting more from your finds.',group:'Journal'},
  loyalty:{title:'AURIX Rewards',eyebrow:'A LITTLE SOMETHING EXTRA',description:'Discover the benefits of being part of the AURIX community.',group:'Discover'},
  'gift-cards':{title:'AURIX Gift Cards',eyebrow:'GIVE A LITTLE MEANING',description:'A thoughtful gift, with room for them to choose.',group:'Discover'},
  membership:{title:'Membership',eyebrow:'THE AURIX CIRCLE',description:'Explore membership benefits and exclusive experiences.',group:'Discover'},
  community:{title:'AURIX Community',eyebrow:'BETTER, TOGETHER',description:'Discover ideas, inspiration and people who love good finds.',group:'Discover'},
  'privacy-policy':{title:'Privacy Policy',eyebrow:'YOUR PRIVACY MATTERS',description:'How AURIX collects, uses and protects personal information.',group:'Legal'},
  'terms-and-conditions':{title:'Terms & Conditions',eyebrow:'THE DETAILS',description:'Terms that apply when you use the AURIX website and services.',group:'Legal'},
  'terms-of-service':{title:'Terms of Service',eyebrow:'THE DETAILS',description:'Terms that apply when you use AURIX services.',group:'Legal'},
  'cookie-policy':{title:'Cookie Policy',eyebrow:'YOUR PREFERENCES',description:'Learn how cookies and similar technologies are used.',group:'Legal'},
  disclaimer:{title:'Disclaimer',eyebrow:'IMPORTANT INFORMATION',description:'Important information about this website and its content.',group:'Legal'},
  accessibility:{title:'Accessibility Statement',eyebrow:'ACCESS FOR EVERYONE',description:'Our commitment to making AURIX accessible to everyone.',group:'Legal'},
  'grievance-redressal':{title:'Grievance Redressal',eyebrow:'WE ARE LISTENING',description:'How to raise a concern and reach our grievance team.',group:'Legal'},
  'refer-and-earn':{title:'Refer & Earn',eyebrow:'SHARE THE GOOD THINGS',description:'Invite friends to discover AURIX.',group:'Discover'},
  launches:{title:'Product Launches',eyebrow:'FIRST LOOK',description:'Discover new launches and what is coming next.',group:'Discover'},
  'special-offers':{title:'Special Offers',eyebrow:'A LITTLE EXTRA',description:'Explore curated offers and seasonal promotions.',group:'Shopping'},
  sitemap:{title:'Sitemap',eyebrow:'EXPLORE AURIX',description:'Browse the main sections of the AURIX website.',group:'Discover'},

  'admin/login':{title:'Admin Sign In',eyebrow:'AURIX CONTROL ROOM',description:'Authorized administrators only.',group:'Admin'},
  admin:{title:'Admin Dashboard',eyebrow:'AURIX CONTROL ROOM',description:'Manage your store operations from one place.',group:'Admin'},
};
export function getPageInfo(slug:string[]):PageInfo {
 const key=slug.join('/');
 if(entries[key]) return entries[key];
 const last=slug.at(-1) || 'page';
 const readable=last.replace(/-/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
 if(slug[0]==='admin') return {title:readable,eyebrow:'AURIX CONTROL ROOM',description:`Manage ${readable.toLowerCase()} for your store.`,group:'Admin'};
 if(slug[0]==='account'&&slug[1]==='orders'&&slug.length===3) return {title:'Order details',eyebrow:'YOUR AURIX PURCHASE',description:'Review your order information and download your invoice when it is ready.',group:'Account'};
 if(slug[0]==='account') return {title:readable,eyebrow:'YOUR AURIX ACCOUNT',description:`View and manage your ${readable.toLowerCase()}.`,group:'Account'};
 if(slug[0]==='checkout') return {title:readable,eyebrow:'SECURE CHECKOUT',description:`Complete your ${readable.toLowerCase()} details.`,group:'Checkout'};
 if(slug[0]==='product') return {title:readable,eyebrow:'PRODUCT DETAILS',description:'Explore product information, details and availability.',group:'Shopping'};
 if(slug[0]==='category') return {title:readable,eyebrow:'SHOP THE EDIT',description:'Explore this curated category from AURIX.',group:'Shopping'};
 return {title:readable,eyebrow:'DISCOVER AURIX',description:'Thoughtful finds for your everyday, with a little more meaning.',group:'Discover'};
}
export const navGroups = [
 {label:'Shop',links:[['Shop All','/shop'],['All Products','/products'],['Categories','/categories'],['New Arrivals','/new-arrivals'],['Best Sellers','/best-sellers'],['Trending','/trending'],['Deals','/deals'],['Brands','/brands']]},
 {label:'Customer Care',links:[['Help Centre','/help'],['Track Order','/track-order'],['Shipping','/shipping-information'],['Returns & Refunds','/return-refund-policy'],['FAQ','/faq'],['Contact','/contact']]},
 {label:'Explore',links:[['About AURIX','/about'],['Journal','/blog'],['Buying Guides','/buying-guides'],['Gift Cards','/gift-cards'],['Rewards','/loyalty']]},
];

export function isKnownPageSlug(slug:string[]):boolean { const key=slug.join('/'); if(entries[key]) return true; if(slug[0]==='category'&&slug.length===2) return true; if(slug[0]==='product'&&slug.length===2) return true; if(slug[0]==='account'&&slug.length>=2) return true; if(slug[0]==='admin'&&slug.length>=1) return true; if(slug[0]==='checkout'&&slug.length>=1) return true; return false; }
