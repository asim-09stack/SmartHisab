# Smart Hisab

Offline-first iOS accounting app for Nepali small businesses. Track income, expenses, customer udhar (credit), payments, and basic reports — all stored locally with Expo SQLite.

## Stack

- Expo SDK 58 · React Native · TypeScript · Expo Router
- Zustand · Expo SQLite · React Hook Form-compatible form patterns · Zod-ready
- Lucide icons · StyleSheet design system · English / नेपाली

## Run (iOS)

```bash
# Prefer Node 22+ (RN 0.88 / Metro warn on Node 20)
npm install
npx expo start
# then press `i` for iOS Simulator, or scan the QR with Expo Go
```

## Phase 1 features

- Onboarding (business + language)
- Home dashboard with period summary + quick actions
- Income / expense / udhar transactions
- Customer ledger with partial payments + reminder share
- Reports (metrics + lightweight charts)
- Settings (profile, language, PIN / Face ID, CSV export)

All money is stored as integer **paisa**. Customer balances are derived from the ledger.
# SmartHisab
