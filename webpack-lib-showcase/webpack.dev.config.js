const path = require('path');

module.exports = {
  mode: 'development',
  entry: './src/demo/index.js',
  output: {
    filename: 'main.js',
  },
  devServer: {
    static: {
      directory: path.resolve(__dirname, 'public'),
    },
    port: 5177,
    hot: true,
    open: false,
  },
};
