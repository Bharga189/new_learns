import './style.css';
import { sections, type Section } from './examples';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing #app root');

const container = document.createElement('div');
container.className = 'app';

const hero = document.createElement('section');
hero.className = 'hero';
hero.innerHTML = `
  <h1>TypeScript Feature Showcase</h1>
  <p>
    From basic types to advanced type-level programming and realtime patterns. Each card includes
    an explanation, a real-world usage note, runnable code and live output.
  </p>
`;
container.appendChild(hero);

const grid = document.createElement('div');
grid.className = 'grid';

const sidebar = document.createElement('nav');
sidebar.className = 'sidebar';

const content = document.createElement('div');
content.className = 'content';

const cardElements = new Map<string, HTMLElement>();

for (const section of sections) {
  const link = document.createElement('a');
  link.className = 'side-link';
  link.href = `#${section.id}`;
  link.textContent = section.title;
  sidebar.appendChild(link);

  const card = document.createElement('article');
  card.className = 'card';
  card.id = section.id;

  const level = document.createElement('div');
  level.className = 'level';
  level.textContent = section.level;
  card.appendChild(level);

  const title = document.createElement('h2');
  title.textContent = section.title;
  card.appendChild(title);

  const explain = document.createElement('p');
  explain.className = 'explain';
  explain.textContent = section.explanation;
  card.appendChild(explain);

  const usage = document.createElement('p');
  usage.className = 'usage';
  usage.innerHTML = `<strong>Realtime usage:</strong> ${section.usage}`;
  card.appendChild(usage);

  const code = document.createElement('pre');
  code.className = 'code';
  code.textContent = section.code;
  card.appendChild(code);

  const output = document.createElement('div');
  output.className = 'output';
  output.textContent = 'Running...';
  card.appendChild(output);

  content.appendChild(card);
  cardElements.set(section.id, output);
}

grid.appendChild(sidebar);
grid.appendChild(content);
container.appendChild(grid);
app.appendChild(container);

function updateActiveLink(): void {
  const hash = window.location.hash || `#${sections[0]?.id ?? ''}`;
  for (const link of sidebar.querySelectorAll<HTMLAnchorElement>('a.side-link')) {
    link.classList.toggle('active', link.getAttribute('href') === hash);
  }
}

window.addEventListener('hashchange', updateActiveLink);
updateActiveLink();

async function runSection(section: Section): Promise<void> {
  const output = cardElements.get(section.id);
  if (!output) return;
  try {
    const result = await section.run();
    output.textContent = String(result);
  } catch (error) {
    output.textContent = `Error: ${error instanceof Error ? error.message : String(error)}`;
    output.style.color = '#f87171';
  }
}

for (const section of sections) {
  void runSection(section);
}
