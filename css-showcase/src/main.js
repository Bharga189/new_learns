import './style.css';

const root = document.documentElement;
const themeToggle = document.querySelector('#theme-toggle');
const vtBox = document.querySelector('#vt-box');
const vtToggle = document.querySelector('#vt-toggle');

let isLight = false;
let stateA = true;

themeToggle?.addEventListener('click', () => {
  isLight = !isLight;
  root.setAttribute('data-theme', isLight ? 'light' : 'dark');
});

vtToggle?.addEventListener('click', () => {
  const update = () => {
    stateA = !stateA;
    vtBox.textContent = stateA ? 'State A' : 'State B';
    vtBox.style.background = stateA
      ? 'var(--color-surface-2)'
      : 'linear-gradient(135deg, var(--color-accent), var(--color-accent-2))';
  };

  if (document.startViewTransition) {
    document.startViewTransition(update);
  } else {
    update();
  }
});
