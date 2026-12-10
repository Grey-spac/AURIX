# AURIX Android application

This is the native Android app workspace for AURIX. The latest production website is the source of truth for brand identity, commerce behaviour, product content, and existing Supabase APIs.

## Architecture

- Native Android UI is built in Kotlin with Jetpack Compose.
- Existing Supabase project remains the production data/auth backend.
- Existing Vercel Next.js application remains the secure server-side commerce/API layer.
- Never place Supabase secret/service-role keys in the Android application.
- This app is intentionally separate from the web app and does not change the production website.

## Current verified production source

- GitHub repository: Aurix-Space/Aurix
- Vercel project: aurix
- Production domain: https://aurix-space.vercel.app
- Production commit at workspace creation: 9a804e6f062c85af112bd1eaa87493d5dd8013c2
- Supabase project ref: twjxjczgdyqstlxhuwsr (ap-south-1)

## Build

Open this folder in Android Studio with the Android Gradle project added in the next implementation stage. CI should build a debug APK and a signed release AAB only when signing secrets are configured. Until then, produce a debug APK for device testing and an unsigned release bundle for internal validation; do not label an unsigned AAB as Play Store ready.
