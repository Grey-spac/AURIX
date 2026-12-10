# AURIX native Android

Native Android app target: Kotlin + Jetpack Compose. Application ID: com.aurix.space.

The UI must be implemented natively. A WebView redirect or a browser wrapper is not an acceptable substitute for the requested application.

Backend contract:
- Supabase project: twjxjczgdyqstlxhuwsr
- Supabase region: ap-south-1
- Use the publishable/anon key only in client configuration.
- Keep SUPABASE_SECRET_KEY server-side in Vercel.
- Use Vercel APIs for authenticated account, order, and privileged actions that require the server secret.

Design direction: retain AURIX's existing black/deep charcoal, warm gold and glass visual identity; use native Compose components, proper bottom navigation, skeleton loading, lazy product grids, image caching, responsive details, and native Android system integration.
