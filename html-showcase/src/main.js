import './style.css';

class UserBadge extends HTMLElement {
  connectedCallback() {
    const name = this.getAttribute('name') || 'User';
    const role = this.getAttribute('role') || 'Member';
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.35rem 0.75rem; border: 1px solid #2a3766; border-radius: 999px; background: #121a33; color: #e9edf9; font: inherit; }
        .role { color: #9aa6c7; font-size: 0.75rem; }
      </style>
      <strong>${name}</strong>
      <span class="role">${role}</span>
    `;
  }
}

class InfoCard extends HTMLElement {
  connectedCallback() {
    this.attachShadow({ mode: 'open' });
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; border: 1px solid #2a3766; border-radius: 12px; padding: 1rem; background: #121a33; }
        ::slotted([slot="title"]) { margin: 0 0 0.5rem; font-size: 1.1rem; }
      </style>
      <slot name="title"></slot>
      <slot></slot>
    `;
  }
}

customElements.define('user-badge', UserBadge);
customElements.define('info-card', InfoCard);

const openDialog = document.querySelector('#open-dialog');
const closeDialog = document.querySelector('#close-dialog');
const dialog = document.querySelector('#demo-dialog');

openDialog?.addEventListener('click', () => dialog?.showModal());
closeDialog?.addEventListener('click', () => dialog?.close());
