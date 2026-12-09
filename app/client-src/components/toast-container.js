import { html, unsafeCSS } from 'lit';

// styles
import toastContainerCSS from '../styles/components/toast-container.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element.js';

const TYPES = ['success', 'danger', 'warning', 'info'];

class ToastContainer extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(toastContainerCSS)
  ];

  static properties = {
    toasts: {},
  };

  constructor() {
    super();

    this.toasts = [];
    this._idCounter = 0;
  }

  /**
   * @param {string} message
   * @param {'success'|'danger'|'warning'|'info'} type
   */
  addToast(message, type = 'success') {
    const id = this._idCounter++;
    const safeType = TYPES.includes(type) ? type : 'success';
    this.toasts = [{ id, message, type: safeType }, ...this.toasts];

    setTimeout(() => this._removeToast(id), 4000);
  }

  _removeToast(id) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
  }

  render() {
    return html`
      ${this.toasts.map(
      (toast) => html`
          <div class="toast show text-bg-${toast.type} border-0" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="d-flex">
              <div class="toast-body">${toast.message}</div>
              <button
                type="button"
                class="btn-close ${toast.type === 'warning' ? '' : 'btn-close-white'} me-2 m-auto"
                @click=${() => this._removeToast(toast.id)}
              ></button>
            </div>
          </div>
        `
    )}
    `;
  }
}

customElements.define('toast-container', ToastContainer);
