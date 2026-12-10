-- AURIX: add 30 additional catalogue products.
-- New products are visible but start with zero stock; set verified stock in Admin before accepting orders.
begin;

insert into public.categories (name, slug, is_active)
values
 ('Electronics','electronics',true),
 ('Accessories','accessories',true),
 ('Fashion','fashion',true),
 ('Home','home',true),
 ('Kitchen','kitchen',true),
 ('Beauty','beauty',true),
 ('Fitness','fitness',true),
 ('Books','books',true)
on conflict (slug) do nothing;

with seed(name,slug,category_name,price,compare_at_price,image_id) as (
 values
  ('Portable Power Bank', 'portable-power-bank', 'Electronics', 1499, 2199, 'photo-1609091839311-d5365f9ff1c5'),
  ('Wireless Charging Pad', 'wireless-charging-pad', 'Electronics', 899, 1299, 'photo-1586953208448-b95a79798f07'),
  ('Laptop Sleeve', 'laptop-sleeve', 'Accessories', 799, 1199, 'photo-1555617981-dac3880eac6e'),
  ('Travel Organiser Set', 'travel-organiser-set', 'Accessories', 699, 999, 'photo-1544816155-12df9643f363'),
  ('Classic Denim Jacket', 'classic-denim-jacket', 'Fashion', 2499, 3499, 'photo-1523398002811-999ca8dec234'),
  ('Everyday Crossbody Bag', 'everyday-crossbody-bag', 'Fashion', 1699, 2499, 'photo-1548036328-c9fa89d128fa'),
  ('Ceramic Planter Pair', 'ceramic-planter-pair', 'Home', 899, 1299, 'photo-1485955900006-10f4d324d411'),
  ('Linen Cushion Covers', 'linen-cushion-covers', 'Home', 699, 999, 'photo-1584100936595-c0654b55a2e2'),
  ('LED Desk Light', 'led-desk-light', 'Home', 1299, 1899, 'photo-1507473885765-e6ed057f782c'),
  ('Glass Water Carafe', 'glass-water-carafe', 'Kitchen', 599, 899, 'photo-1513558161293-cdeb765edfd4'),
  ('Bamboo Serving Tray', 'bamboo-serving-tray', 'Kitchen', 749, 1099, 'photo-1490312278390-ab64016e0aa9'),
  ('Insulated Lunch Box', 'insulated-lunch-box', 'Kitchen', 899, 1299, 'photo-1606787366850-de6330128bfc'),
  ('Face Care Travel Kit', 'face-care-travel-kit', 'Beauty', 799, 1199, 'photo-1608248543803-ba4f8c70ae0b'),
  ('Daily Moisture Lotion', 'daily-moisture-lotion', 'Beauty', 549, 799, 'photo-1608248543803-ba4f8c70ae0b'),
  ('Scented Body Mist', 'scented-body-mist', 'Beauty', 699, 999, 'photo-1541643600914-78b084683601'),
  ('Resistance Band Set', 'resistance-band-set', 'Fitness', 499, 799, 'photo-1598289431512-b97b0917affc'),
  ('Adjustable Dumbbell', 'adjustable-dumbbell', 'Fitness', 2499, 3299, 'photo-1583454110551-21f2fa2afe61'),
  ('Sports Gym Bag', 'sports-gym-bag', 'Fitness', 1199, 1799, 'photo-1517836357463-d25dfeac3438'),
  ('Hardcover Planner', 'hardcover-planner', 'Books', 499, 749, 'photo-1517842645767-c639042777db'),
  ('Creative Sketchbook', 'creative-sketchbook', 'Books', 349, 499, 'photo-1513364776144-60967b0f800f'),
  ('Classic Novel Set', 'classic-novel-set', 'Books', 999, 1499, 'photo-1544947950-fa07a98d237f'),
  ('Minimal Pendant Necklace', 'minimal-pendant-necklace', 'Fashion', 899, 1399, 'photo-1611652022419-a9419f74343d'),
  ('Leather Card Holder', 'leather-card-holder', 'Accessories', 599, 899, 'photo-1627123424574-724758594e93'),
  ('Polar Fleece Blanket', 'polar-fleece-blanket', 'Home', 1299, 1899, 'photo-1600369671236-e74521d4b6ad'),
  ('Electric Kettle', 'electric-kettle', 'Kitchen', 1499, 2199, 'photo-1570197788417-0e82375c9371'),
  ('Bluetooth Neckband', 'bluetooth-neckband', 'Electronics', 1299, 1899, 'photo-1505740420928-5e560c06d30e'),
  ('Travel Makeup Pouch', 'travel-makeup-pouch', 'Beauty', 449, 699, 'photo-1596462502278-27bfdc403348'),
  ('Running Waist Pack', 'running-waist-pack', 'Fitness', 599, 899, 'photo-1553062407-98eeb64c6a62'),
  ('Tabletop Photo Frame', 'tabletop-photo-frame', 'Home', 499, 749, 'photo-1513519245088-0e12902e5a38'),
  ('Stainless Steel Flask', 'stainless-steel-flask', 'Kitchen', 799, 1199, 'photo-1602143407151-7111542de6e8')
)
insert into public.products
 (name,slug,category_id,short_description,description,price,compare_at_price,currency,stock_quantity,status,is_featured,is_new,images,attributes,is_visible,is_best_seller,is_trending)
select
 s.name,
 s.slug,
 c.id,
 s.name || ' from the AURIX everyday collection.',
 s.name || ' — a curated catalogue item. Confirm product specifications, images, pricing and inventory before selling.',
 s.price,
 s.compare_at_price,
 'INR',
 0,
 'active',
 false,
 true,
 jsonb_build_array(jsonb_build_object('url','https://images.unsplash.com/' || s.image_id || '?auto=format&fit=crop&w=900&q=85','alt',s.name)),
 '{}'::jsonb,
 true,
 false,
 false
from seed s
join public.categories c on c.slug=lower(replace(s.category_name,' ','-'))
on conflict (slug) do nothing;

commit;
