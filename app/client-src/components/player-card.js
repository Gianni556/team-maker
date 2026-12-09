import { html, unsafeCSS } from 'lit';

// styles
import playerCardCSS from '../styles/components/player-card.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element.js';

/**
 * Shows one player (photo, name, skills).
 * Buttons etc. can be put in the slot 'actions'.
 * With the attribute 'compact' it is smaller (used in the team columns).
 */
class PlayerCard extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(playerCardCSS)
  ];

  static properties = {
    player: { type: Object },
    compact: { type: Boolean, reflect: true }
  };

  constructor() {
    super();
    this.player = null;
    this.compact = false;
  }

  _initials(name) {
    return name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map(part => part[0].toUpperCase())
      .join('');
  }

  render() {
    if (!this.player) return html``;
    const { name, skills, goalkeeperOnly, photo } = this.player;

    return html`
      <div class="player">
        ${photo
          ? html`<img class="avatar" src=${photo} alt="Photo of ${name}" />`
          : html`<div class="avatar avatar-initials">${this._initials(name)}</div>`}

        <div class="info">
          <div class="name">
            ${name}
            ${goalkeeperOnly ? html`<span class="badge text-bg-warning ms-1">GK</span>` : ''}
          </div>
          <div class="skills text-body-secondary">
            <span title="Offense">ATT ${skills.offense}</span>
            <span title="Defense">DEF ${skills.defense}</span>
          </div>
        </div>

        <div class="actions">
          <slot name="actions"></slot>
        </div>
      </div>
    `;
  }
}

customElements.define('player-card', PlayerCard);
