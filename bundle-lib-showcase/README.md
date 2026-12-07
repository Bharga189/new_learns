# Bundle Library Usage Showcase

A small project that builds a reusable library with Vite library mode and consumes it in a
real-time demo app.

## Structure

- `src/lib` — library source (`createStore`, `formatCurrency`, `debounce`, `clamp`, `createId`)
- `src/demo` — consumer demo app
- `dist-lib` — generated library bundles (ESM + UMD)
- `dist-demo` — generated demo app

## Commands

```bash
npm run build:lib   # build the library bundle
npm run dev         # run the demo app
npm run build:demo  # build the demo app
npm run preview     # preview the built demo
```

## Real-time usage examples

- Reactive cart store with subscriptions
- Debounced product search
- Currency formatting
- Dynamic import of the built library bundle
