# ULLEMAAA — Luxury Attar & Fragrance E-Commerce Site

Full frontend e-commerce site for ULLEMAAA, a luxury attar/fragrance brand, with a Firebase-backed admin panel for live content and order management.

## Tech Stack
- HTML5, CSS3, Vanilla JavaScript
- Firebase (Firestore) — orders, subscribers, reviews, live site config
- Coupon system, product catalog, cart & checkout flow

## Setup
1. This repo's Firebase client config in `firebase.js` is safe to keep public — Firebase security is enforced via Firestore Security Rules on the backend, not by hiding this key.
2. The admin panel is `admin-panel.html`. Set your own password by replacing `CHANGE_THIS_PASSWORD` inside it before deploying.
3. Do not link to the admin panel from public pages — treat its filename as private even though it's not a real secret anymore after renaming.

## Live Demo
https://ullemaaa.in
