# CashyPera Tracker

A global personal finance tracker by **Kris Creatives**.

## Current app

- Responsive dashboard with balance, income, and expense summaries
- Add, edit, delete, and search transactions
- Monthly and yearly income views
- Monthly category budgets
- Savings goals and activity history
- Reports and CSV export
- Dashboard trends and budget charts
- Supabase email/password authentication foundation
- Supabase database tables with Row Level Security
- Browser-local persistence remains active until cloud data migration is completed

## Supabase setup for local development

1. Copy `.env.example` to a new file named `.env.local`.
2. Add your Supabase project URL and **publishable** API key to `.env.local`.
3. Never place a Supabase secret or service-role key in frontend environment variables.
4. Install dependencies and start Vite:

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

The Supabase project URL and publishable key are available in the Supabase project's API settings. The `.env.local` file is ignored by Git and must not be committed.

## Authentication URLs

For local testing, configure the Supabase Auth URL settings:

- Site URL: `http://localhost:5173`
- Redirect URL allow list: `http://localhost:5173/**`

Add the production Workers URL and custom domain to the allow list when those domains are ready.

Email confirmation may require a configured SMTP provider for reliable delivery. Supabase's default email sender is intended for limited development use; configure custom SMTP before public launch.

## Build and deploy

```bash
npm run build
npx wrangler login
npm run deploy
```

The first deployment may ask you to authenticate with Cloudflare and confirm the Workers project details. A custom domain can be connected in Cloudflare after the initial deployment.

## Next milestones

1. Finish and test email authentication
2. Safely import existing browser data into the signed-in account
3. Sync transactions, budgets, savings goals, and settings across devices
4. Add budget and savings notifications
5. Add verified PayPal lifetime Ad-Free entitlement
6. Review privacy, backups, accessibility, and production readiness

## Brand

Kris Creatives · AI-Powered Digital Solutions Specialist
