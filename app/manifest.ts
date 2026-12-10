import type {MetadataRoute} from 'next';
export default function manifest():MetadataRoute.Manifest{
 return {
  id:'/',
  name:'AURIX — Thoughtful finds for everyday',
  short_name:'AURIX',
  description:'Discover fashion, technology, home and everyday essentials.',
  start_url:'/',
  scope:'/',
  display:'standalone',
  display_override:['standalone','minimal-ui'],
  background_color:'#f7f3eb',
  theme_color:'#d5a64f',
  orientation:'portrait-primary',
  icons:[
   {src:'/brand/aurix-icon.png',sizes:'512x512',type:'image/png',purpose:'any'},
   {src:'/brand/aurix-icon.png',sizes:'512x512',type:'image/png',purpose:'maskable'}
  ]
 };
}
