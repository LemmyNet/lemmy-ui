# Working on Lemmy UI

Lemmy UI uses TypeScript and Inferno. The server renders the initial page and the browser hydrates it. Follow the [code conventions](CONTRIBUTING.md#code-conventions) for the part you're changing.

## By task

- **Setting up a checkout** — Run `git submodule update --init lemmy-translations` to use the pinned revision, then `pnpm install --frozen-lockfile`. See [front-end development](https://join-lemmy.org/docs/contributors/10-front-end-development.html) for backend configuration and `pnpm dev`.
- **Changing components** — Check [shared UI controls](src/shared/components/ui) and [common components](src/shared/components/common) for reusable elements. Follow the [component and state conventions](CONTRIBUTING.md#components--state).
- **Changing routes or data loading** — Start with the [route table](src/shared/utils/routes.ts). On a direct load, the [server handler](src/server/handlers/catch-all-handler.tsx) calls the route's `fetchInitialData` if defined. Check in-app navigation too, since the component may fetch its own data.
- **Changing visible text** — Look for existing keys in `lemmy-translations/frontend/en.json`. Don't edit `src/shared/translations/` directly. [The generator](generate_translations.js) rebuilds it during `pnpm lint`.

## Before pushing

Run `pnpm lint` and, when relevant, `pnpm test`. For UI changes, follow the [viewport, theme and screenshot checks](CONTRIBUTING.md#ssr--pr-checks). See [Woodpecker](.woodpecker.yml) for the full set of PR checks.
