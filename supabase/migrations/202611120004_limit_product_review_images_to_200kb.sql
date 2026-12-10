-- Enforce the same 200 KB WebP limit used by client-side review image compression.
update storage.buckets
set file_size_limit=204800,
    allowed_mime_types=array['image/webp']
where id='product-review-images';
