const path = require('path');

module.exports = {
  mode: 'production',
  entry: './src/lib/index.js',
  output: {
    path: path.resolve(__dirname, 'dist-lib'),
    filename: 'webpack-lib.js',
    library: {
      name: 'WebpackLib',
      type: 'umd',
    },
    globalObject: 'this',
  },
};
