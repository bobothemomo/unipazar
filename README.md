# UniPazar

A second-hand and swap market designed for Hacettepe students, as a working app for Android and the web. The interface was designed in Figma first and then built with React, TypeScript and Capacitor.

**[Try it in the browser](https://bobothemomo.github.io/projects/unipazar/app/)** · [Download the APK](https://bobothemomo.github.io/projects/unipazar/UniPazar.apk)

This is a portfolio demo, not an official Hacettepe University app. There is no server: accounts, listings, photos and messages stay on the device, and the other people are sample users who answer by themselves.

## What works

- Sign-up and sign-in with a university address, two-step code, password reset with a 4-digit code
- Home, categories, search with suggestions and filters, favourites with price drop notices
- Adding, editing and deleting listings with up to three photos
- Chat with sample users, swap and price offers, counter offers, hand-over, reviews and history
- Account details, security settings, activity log, Turkish and English

## Run

```
npm install
npm run dev
```

Opens on http://localhost:5175. Add `?demo=1` to start in the demo account and `?lang=en` or `?lang=tr` to choose the language.

## Android

`npm run android`, then `gradlew assembleRelease` in `android/`. Signing reads `android/keystore.properties`, which is not in the repository.

## Layout

| Path | What it holds |
|---|---|
| `src/store.ts` | Saved state, accounts, listings, offers |
| `src/bot.ts` | How the sample users answer and judge offers |
| `src/seed.ts` | Sample people, listings and the demo account |
| `src/screens/` | The screens |
| `art/urunler.py` | Blender script that models and renders the product pictures |
| `art/hazirla.mjs`, `art/ikonlar.mjs` | Turn the art into app files and launcher icons |
