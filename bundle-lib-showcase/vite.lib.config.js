export default {
  build: {
    lib: {
      entry: 'src/lib/index.js',
      name: 'RealtimeKit',
      fileName: (format) => `realtime-kit.${format}.js`,
    },
    outDir: 'dist-lib',
    emptyOutDir: true,
  },
};
