# CashyPera Tracker

A global personal finance tracker by **Kris Creatives**.

## Current prototype

- Responsive dashboard with balance, income, and expense summaries
- Add income and expense transactions
- Search transactions
- Select a display currency (USD, PHP, EUR, GBP, JPY, AUD, CAD, SGD)
- Browser-local persistence for prototype transactions
- Cloudflare Workers static asset deployment configuration

> **Important:** This is an early frontend prototype. Transactions currently stay in the browser where they were entered. Sign-in, secure cloud synchronization, budgets, savings goals, reports, payments, and advertising are not connected yet. Do not treat this prototype as a secure financial record system.

## Run locally

Requirements: Node.js and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Build and deploy

```bash
npm run build
npx wrangler login
npm run deploy
```

The first deployment may ask you to authenticate with Cloudflare and confirm the Workers project details. A custom domain can be connected in Cloudflare after the initial deployment.

## Planned milestones

1. Complete dashboard and transaction experience
2. Add Supabase authentication, database tables, and Row Level Security
3. Add budgets, savings goals, and reports
4. Add verified PayPal lifetime Ad-Free entitlement
5. Review privacy, backups, accessibility, and production readiness

## Brand

Kris Creatives · AI-Powered Digital Solutions Specialist
