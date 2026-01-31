# OIDC Debugging Tool

## Project Overview
An OIDC/Auth0 debugging and educational tool built with Next.js (App Router). It allows users to configure Auth0 settings dynamically and step through OAuth2/OIDC flows interactively, inspecting every request and response.

## Tech Stack
- **Next.js 16** with App Router and `src/` directory
- **jose** for JWT decoding
- **shadcn/ui** + Tailwind CSS v4 for UI components
- **TypeScript** throughout

## Architecture
- Auth0 config is stored in localStorage (client) and `.oidc-debug-config.json` (server) for dynamic configuration
- All three flows (Auth Code + PKCE, Client Credentials, Device Flow) use manual HTTP calls via API routes for full transparency
- Auth Code flow stores PKCE verifier and state in httpOnly cookies, pauses at callback for user to trigger token exchange
- API routes return `{ request, response }` objects so the UI can display both the outgoing request and incoming response
- No middleware - everything runs in Node.js runtime

## Commands
- `npm run dev` - Start dev server (Turbopack)
- `npm run build` - Production build
- `npm run lint` - ESLint

## Key Files
- `src/lib/config-store.ts` - Server-side config read/write (.oidc-debug-config.json)
- `src/lib/auth0.ts` - PKCE + authorize URL generation helpers
- `src/lib/jwt.ts` - JWT decode utility
- `src/app/config/page.tsx` - Configuration page
- `src/app/flows/auth-code/page.tsx` - Auth Code + PKCE flow (most complex)
- `src/app/flows/client-credentials/page.tsx` - Client Credentials flow
- `src/app/flows/device-flow/page.tsx` - Device Authorization flow
- `src/app/tokens/page.tsx` - JWT inspector (paste any token)
- `src/app/api/auth-code/` - start, callback, exchange routes
- `src/app/api/client-credentials/route.ts` - Client credentials token request
- `src/app/api/device-flow/` - start, poll routes

## Conventions
- Use `"use client"` directive for interactive pages
- Wrap pages using `useSearchParams()` in `<Suspense>`
- API routes return `{ request, response }` objects so the UI can display both
- shadcn/ui components in `src/components/ui/`
- Custom components in `src/components/`
- Config file `.oidc-debug-config.json` is gitignored (contains secrets)
