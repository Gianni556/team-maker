import { html, unsafeCSS } from 'lit';

// styles
import teamColumnCSS from '../styles/components/team-column.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element.js';

// components
import './player-card.js';

// services
import { teamStats } from '../services/team-service.js';

/**
 * One team with its players. Players can be moved with drag and drop
 * or (on phones where drag and drop does not work) with the select.
 *
 * fires 'player-move' with detail { playerId, toTeam }
 */
class TeamColumn extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(teamColumnCSS)
  ];

  static properties = {
    team: { type: Object },
    teamIndex: { type: Number },
    teamNames: { type: Array },
    editable: { type: Boolean },
    _dragOver: { state: true }
  };

  constructor() {
    super();
    this.team = null;
    this.teamIndex = 0;
    this.teamNames = [];
    this.editable = false;
    this._dragOver = false;
  }

  _fireMove(playerId, toTeam) {
    this.dispatchEvent(new CustomEvent('player-move', {
      detail: { playerId, toTeam },
      bubbles: true,
      composed: true
    }));
  }

  _onDragStart(event, player) {
    event.dataTransfer.setData('text/plain', player.id);
    event.dataTransfer.effectAllowed = 'move';
  }

  _onDragOver(event) {
    if (!this.editable) return;
    event.preventDefault(); // needed so 'drop' is allowed
    this._dragOver = true;
  }

  _onDrop(event) {
    event.preventDefault();
    this._dragOver = false;
    const playerId = event.dataTransfer.getData('text/plain');
    if (playerId) this._fireMove(playerId, this.teamIndex);
  }

  render() {
    if (!this.team) return html``;
    const stats = teamStats(this.team);

    return html`
      <div class="card team ${this._dragOver ? 'drag-over' : ''}"
           @dragover=${this._onDragOver}
           @dragleave=${() => this._dragOver = false}
           @drop=${this._onDrop}>

        <div class="card-header team-header" style="border-top-color: ${this.team.color}">
          <div class="d-flex justify-content-between align-items-center">
            <strong>
              <span class="color-dot" style="background-color: ${this.team.color}"></span>
              ${this.team.name}
            </strong>
            <span class="badge text-bg-secondary">${this.team.players.length} players</span>
          </div>
          <small class="text-body-secondary">
            Strength ${stats.total} · ATT ${stats.offense} · DEF ${stats.defense}
          </small>
        </div>

        <div class="card-body players">
          ${this.team.players.length === 0
            ? html`<p class="text-body-secondary small mb-0">No players</p>`
            : ''}
          ${this.team.players.map(player => html`
            <player-card compact
                         .player=${player}
                         draggable=${this.editable ? 'true' : 'false'}
                         class=${this.editable ? 'draggable' : ''}
                         @dragstart=${(e) => this._onDragStart(e, player)}>
              ${this.editable ? html`
                <select slot="actions" class="form-select form-select-sm move-select"
                        title="Move to other team"
                        @change=${(e) => this._fireMove(player.id, Number(e.target.value))}>
                  ${this.teamNames.map((name, i) => html`
                    <option value=${i} ?selected=${i === this.teamIndex}>${name}</option>
                  `)}
                </select>
              ` : ''}
            </player-card>
          `)}
        </div>
      </div>
    `;
  }
}

customElements.define('team-column', TeamColumn);
