function formatCurrency(value, currency) {
  currency = currency || 'USD';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency,
  }).format(value);
}

function debounce(fn, delay) {
  delay = delay || 200;
  var timer;
  return function () {
    var args = arguments;
    clearTimeout(timer);
    timer = setTimeout(function () {
      fn.apply(null, args);
    }, delay);
  };
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

module.exports = {
  formatCurrency: formatCurrency,
  debounce: debounce,
  clamp: clamp,
};
