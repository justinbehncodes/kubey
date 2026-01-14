# Kubey Marketing Site

This is the marketing website for Kubey, built with Next.js 15 and deployed to Vercel.

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Open http://localhost:3000
```

## Build

```bash
# Production build
npm run build

# Preview production build
npm run start
```

## Deployment

### Automatic Deployment (GitHub Actions)

The site automatically deploys to Vercel when changes are pushed to the `main` branch. Pull requests get preview deployments.

#### Setup

1. Create a Vercel account and link your GitHub repository
2. Get your Vercel credentials:
   - `VERCEL_TOKEN`: Create at https://vercel.com/account/tokens
   - `VERCEL_ORG_ID`: Find in your Vercel project settings
   - `VERCEL_PROJECT_ID`: Find in your Vercel project settings

3. Add these as GitHub repository secrets:
   - Go to your repo → Settings → Secrets and variables → Actions
   - Add: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`

### Manual Deployment

1. Install Vercel CLI: `npm i -g vercel`
2. Login: `vercel login`
3. Deploy: `vercel --prod`

Or use the Vercel Dashboard:

1. Go to [vercel.com](https://vercel.com)
2. Import your GitHub repository
3. Set root directory to `site`
4. Framework preset: Next.js
5. Deploy

## Project Structure

```
site/
├── src/
│   ├── app/                    # Next.js App Router pages
│   │   ├── page.tsx            # Homepage
│   │   ├── features/           # Features page
│   │   ├── pricing/            # Pricing page
│   │   ├── community/          # Community page
│   │   └── docs/               # Documentation
│   ├── components/
│   │   ├── layout/             # Navbar, Footer
│   │   ├── marketing/          # Hero, Features, CTA
│   │   └── docs/               # Documentation components
│   └── lib/                    # Utilities
├── public/                     # Static assets
├── package.json
└── vercel.json                 # Vercel configuration
```

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **Icons**: Lucide React
- **Analytics**: Vercel Analytics

## Adding Screenshots

Replace the placeholder images in `/public/images/`:

- `hero-screenshot.png` - Dashboard screenshot for hero section
- `comparison-demo.gif` - Animated comparison feature demo
- `logo.svg` - Kubey logo
- `og-image.png` - Social media preview image (1200x630)

## Customization

### Social Links

Update the links in:
- `src/components/layout/Navbar.tsx`
- `src/components/layout/Footer.tsx`
- `src/app/community/page.tsx`

### Colors

Customize the color scheme in `src/app/globals.css`:

```css
@theme {
  --color-primary: #3b82f6;
  --color-kubey-blue: #3b82f6;
  --color-kubey-purple: #8b5cf6;
}
```

### Analytics

Vercel Analytics is included by default. For additional analytics:

```tsx
// src/app/layout.tsx
import { Analytics } from '@vercel/analytics/react'
```
