import { html, unsafeCSS } from 'lit';

// styles
import groupViewCSS from '../styles/views/group-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// components
import '../components/player-card.js';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';

/**
 * Detail view of a group: players and gameplans (open + played games)
 */
class GroupView extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(groupViewCSS)
  ];

  static properties = {
    groupId: { type: String },
    _group: { state: true },
    _deletePlayerId: { state: true }
  };

  constructor() {
    super();
    this.groupId = '';
    this._group = null;
    this._deletePlayerId = null;
  }

  updated(changed) {
    if (changed.has('groupId') && this.groupId) {
      this._loadGroup();
    }
  }

  _loadGroup() {
    api.getGroup(this.groupId)
    .then(group => this._group = group)
    .catch(err => {
      getToastService().showToast(`Could not load the group: ${err.message}`, 'danger');
      this.navigate('/');
    });
  }

  // REQ07
  async _deletePlayer(player) {
    try {
      await api.deletePlayer(this.groupId, player.id);
      getToastService().showToast(`${player.name} deleted`);
      this._deletePlayerId = null;
      this._loadGroup();
    } catch (err) {
      getToastService().showToast(`Could not delete the player: ${err.message}`, 'danger');
    }
  }

  _formatDate(iso) {
    return new Date(iso).toLocaleString('de-AT', { dateStyle: 'medium', timeStyle: 'short' });
  }

  _renderPlayer(player) {
    const confirm = this._deletePlayerId === player.id;

    return html`
      <li class="list-group-item">
        <player-card .player=${player}>
          <div slot="actions" class="d-flex gap-1 flex-wrap justify-content-end">
            ${confirm
              ? html`
                <button class="btn btn-sm btn-danger" @click=${() => this._deletePlayer(player)}>Delete</button>
                <button class="btn btn-sm btn-outline-secondary" @click=${() => this._deletePlayerId = null}>Cancel</button>`
              : html`
                <a class="btn btn-sm btn-outline-primary" href="/groups/${this.groupId}/players/${player.id}/edit">Edit</a>
                <button class="btn btn-sm btn-outline-danger" @click=${() => this._deletePlayerId = player.id}>Delete</button>`}
          </div>
        </player-card>
      </li>
    `;
  }

  _renderGameplans(gameplans, emptyText) {
    if (gameplans.length === 0) {
      return html`<p class="text-body-secondary">${emptyText}</p>`;
    }

    // newest first
    const sorted = [...gameplans].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    return html`
      <div class="list-group mb-3">
        ${sorted.map(plan => {
          const finished = plan.games.filter(g => g.finished).length;
          return html`
            <a class="list-group-item list-group-item-action d-flex justify-content-between align-items-center"
               href="/groups/${this.groupId}/gameplans/${plan.id}">
              <div>
                <div class="fw-semibold">${this._formatDate(plan.createdAt)}</div>
                <small class="text-body-secondary">
                  ${plan.teams.length} teams · ${plan.games.length} games · ${plan.settings.gameDuration} min per game
                </small>
              </div>
              <span class="badge ${finished === plan.games.length ? 'text-bg-success' : 'text-bg-secondary'}">
                ${finished}/${plan.games.length} played
              </span>
            </a>
          `;
        })}
      </div>
    `;
  }

  render() {
    if (!this._group) {
      return html`<div class="spinner-border text-secondary" role="status"></div>`;
    }

    const group = this._group;
    const players = [...group.players].sort((a, b) => a.name.localeCompare(b.name));
    const openPlans = group.gameplans.filter(p => p.status !== 'played');
    const playedPlans = group.gameplans.filter(p => p.status === 'played');

    return html`
      <a class="back-link" href="/">&larr; All groups</a>

      <div class="header">
        <h1 class="mb-0">${group.name}</h1>
        <div class="d-flex gap-2 flex-wrap">
          <a class="btn btn-outline-secondary" href="/groups/${this.groupId}/edit">Edit Group</a>
          <a class="btn btn-primary ${players.length < 2 ? 'disabled' : ''}"
             href="/groups/${this.groupId}/gameplans/new">Create Gameplan</a>
        </div>
      </div>

      <div class="row g-4">
        <section class="col-12 col-lg-6">
          <div class="d-flex justify-content-between align-items-center mb-2">
            <h2 class="h4 mb-0">Players <span class="text-body-secondary fs-6">(${players.length})</span></h2>
            <a class="btn btn-sm btn-success" href="/groups/${this.groupId}/players/new">+ Add Player</a>
          </div>

          ${players.length === 0
            ? html`<p class="text-body-secondary">No players in this group yet. Add the first one!</p>`
            : html`<ul class="list-group">${players.map(p => this._renderPlayer(p))}</ul>`}
        </section>

        <section class="col-12 col-lg-6">
          <h2 class="h4">Gameplans</h2>
          ${this._renderGameplans(openPlans, 'No open gameplans.')}

          <h2 class="h4">Played Games</h2>
          ${this._renderGameplans(playedPlans, 'No played games yet.')}
        </section>
      </div>
    `;
  }
}

customElements.define('group-view', GroupView);
