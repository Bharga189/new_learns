const store = require('./store');
const utils = require('./utils');

module.exports = {
  createStore: store.createStore,
  formatCurrency: utils.formatCurrency,
  debounce: utils.debounce,
  clamp: utils.clamp,
  libraryInfo: {
    name: 'WebpackLib',
    version: '1.0.0',
  },
};
