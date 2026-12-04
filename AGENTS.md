# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - App shell only: global state (screen, saved activities, account, map, modals) and screen routing. Keep it thin; UI lives in pages/components.
- `src/pages/` - One file per screen: `HomePage`, `AllActivitiesPage`, `ActivitiesPage` (category listing), `DetailPage`, `ProfilePage`, `PaymentPage`, `PaymentConfirmationPage`, `HowItWorksPage`, `AboutPage`, `ContactPage`
- `src/components/` - Shared UI: `Header`, `Footer`, `ActivityCard`, `ListingActivityCard`, `HomeActivityCard`, `Filters`, `MapModal`, `RegistrationModal`, `ConsultationModal`, `FlowBreadcrumbs`, `PublicBackButton`, `Toast`, `icons`
- `src/types.ts` - Shared types (`Screen`, `Activity`, `MapView`, `CatalogFilters`, `RegistrationData`…)
- `src/lib/activities.ts` - Filtering, neighborhood and map-position helpers
- `src/data/` - Static content for home, "Cómo funciona"/FAQ and similar activities
- `src/catalog.ts`, `src/activityDetails.ts`, `src/activityDescriptions.ts` - Activity catalog, detail sheets and descriptions
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import (breakpoints in use: 768px and 1024px)
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

## Code quality

- Use double quotes for strings containing apostrophes (`"We're here to help"`), or escape them in single-quoted strings. An unescaped apostrophe in a single-quoted string breaks the build.
- Ensure JSX tags are closed and braces are balanced.
- Export components as default exports.
- Import across folders with the `@/` alias (e.g. `import Header from "@/components/Header"`).

## Responsive (required)

Every change must work at 390px (mobile) and 1440px (desktop) with no horizontal scroll. The audience is people over 55: body text ≥16px, AA contrast, touch targets ≥44px, nothing that depends on hover.

## Team agents

Role definitions live in `.claude/agents/`:

- `disenador-responsive` - builds/changes screens and components
- `contenido` - copy and activity catalog data
- `revisor-qa` - read-only review: build, responsive, accessibility, full flows

When several agents work in parallel, give each its own branch/worktree and keep tasks scoped to different files under `src/pages/` or `src/components/`. Changes to shared components or `src/index.css` should be done by one agent at a time. Run `revisor-qa` before merging.
