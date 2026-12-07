# Webpack Library Usage Showcase

A small Webpack project that builds a reusable UMD library and consumes it in a real-time demo app.

## Structure

- `src/lib` — library source (`createStore`, `formatCurrency`, `debounce`, `clamp`)
- `src/demo` — consumer demo app
- `dist-lib` — generated UMD library bundle
- `dist-demo` — generated demo bundle
- `public` — dev server static HTML

## Commands

```bash
npm run build:lib   # build the UMD library bundle
npm run build:demo  # build the demo app
npm run dev         # run the webpack dev server
```

## Real-time usage examples

- Reactive cart store with subscriptions
- Debounced product search
- Currency formatting
- Library info from the built bundle
