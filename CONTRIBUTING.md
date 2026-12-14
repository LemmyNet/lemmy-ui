# Contributing

See [here](https://join-lemmy.org/docs/contributors/11-front-end-contributors) for front-end contributing Instructions.

## Code conventions

### TypeScript & Style
- Follow the [Google TypeScript Style Guide](https://google.github.io/styleguide/tsguide.html).
    - Use `CONSTANT_CASE` for global constant values. Use a `const`, not a function, for static values.
    - Use `camelCase` for local variables, functions, and class members.
- Prefer `type` over `interface`.
- Prefer explicit `if / else` blocks with `return` in each branch instead of early returns with mutable variables.
- Reuse types and enums from `lemmy-js-client` instead of redefining them.

### Project Structure & Constants
- **Constants:** Keep global constant variables in `src/shared/constants/`. Use `src/shared/utils/config.ts` for app-wide environment/dynamic configuration.
- **File Organization:** 
    - Keep larger components in their own files.
    - Keep small, single-use helper functions or sub-components inside their parent file. 
    - Only move a helper or sub-component to a separate file (or a `utils/` or `common/` folder) if it is reused across multiple files or is too large to maintain in one file.

### Components & State
- Use functional components when a component has no state; only use class components when state is needed.
- Put event handlers and helpers as top-level functions (taking the component instance) instead of arrow methods or closures inside classes.
- Keep variables near the top of components / `render` and JSX at the bottom.
- Pass plain data as props instead of JSX / `InfernoNode`.
- For customizable styling, accept optional `className` / `classNames` props instead of adding extra style booleans.
- Keep API request and `loading` state in the parent component and pass `loading` as a prop (use `itemLoading` for lists). Store the full `RequestState` instead of resetting it to `undefined`.

### CSS, Bootstrap & UI
- Use Bootstrap 5.3 utilities and responsive classes (such as `d-none`, `offcanvas-lg`) before adding custom CSS or custom JS breakpoint logic.
- Use `classNames(...)` instead of template strings, and use object syntax (`{ "py-1": menuClassName }`) instead of `condition && "class"`.
- Use Bootstrap/theme CSS variables instead of hardcoded colors, and existing i18n keys for user-visible text.
- Keep buttons and search inputs with default Bootstrap rounded corners (use `btn-sm` for smaller buttons); use `rounded-pill` for info badges.
- Avoid custom animations or timers unless clearly needed.

### SSR & PR Checks
- Guard browser-only code (`window`, `document`, `localStorage`, DOM libraries) for SSR.
- Run `pnpm lint` (and `pnpm test` if relevant) before pushing.
- For UI changes, check mobile and desktop widths and light/dark themes, and attach before/after screenshots to your PR.