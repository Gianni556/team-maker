import { html, unsafeCSS } from 'lit';

// styles
import gameplanViewCSS from '../styles/views/gameplan-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// components
import '../components/team-column.js';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { standings, formatMinute } from '../services/team-service.js';

/**
 * REQ11: own view for a gameplan (writing goals, finishing games)
 * REQ04: print the gameplan
 */
class GameplanView extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(gameplanViewCSS)
  ];

  static properties = {
    groupId: { type: String },
    planId: { type: String },
    _group: { state: true },
    _plan: { state: true },
    _confirmDelete: { state: true }
  };

  constructor() {
    super();
    this.groupId = '';
    this.planId = '';
    this._group = null;
    this._plan = null;
    this._confirmDelete = false;
  }

  updated(changed) {
    if ((changed.has('groupId') || changed.has('planId')) && this.groupId && this.planId) {
      this._load();
    }
  }

  async _load() {
    try {
      const group = await api.getGroup(this.groupId);
      const plan = group.gameplans.find(p => p.id === this.planId);
      if (!plan) throw new Error('Gameplan not found');
      this._group = group;
      this._plan = plan;
    } catch (err) {
      getToastService().showToast(`Could not load the gameplan: ${err.message}`, 'danger');
      this.navigate(`/groups/${this.groupId}`);
    }
  }

  /**
   * Saves the changes in the backend. If it fails the old state is loaded again.
   */
  async _save(changes) {
    this._plan = { ...this._plan, ...changes };
    try {
      this._plan = await api.updateGameplan(this.groupId, this.planId, changes);
    } catch (err) {
      getToastService().showToast(`Could not save: ${err.message}`, 'danger');
      this._load();
    }
  }

  // ---------- games ----------

  _updateGame(index, changes) {
    const games = this._plan.games.map((g, i) => (i === index ? { ...g, ...changes } : g));
    this._save({ games });
  }

  _setGoals(index, field, value) {
    const goals = value === '' ? null : Math.max(0, Number.parseInt(value, 10) || 0);
    this._updateGame(index, { [field]: goals });
  }

  _finishGame(index, finished) {
    const game = this._plan.games[index];
    const changes = { finished };
    // a finished game without goals is 0:0
    if (finished) {
      changes.goalsA = game.goalsA ?? 0;
      changes.goalsB = game.goalsB ?? 0;
    }
    this._updateGame(index, changes);
  }

  // ---------- teams (REQ09: always changeable) ----------

  _onPlayerMove(event) {
    const { playerId, toTeam } = event.detail;
    const fromTeam = this._plan.teams.findIndex(t => t.players.some(p => p.id === playerId));
    if (fromTeam === -1 || fromTeam === toTeam) return;

    const teams = this._plan.teams.map(t => ({ ...t, players: [...t.players] }));
    const index = teams[fromTeam].players.findIndex(p => p.id === playerId);
    const [player] = teams[fromTeam].players.splice(index, 1);
    teams[toTeam].players.push(player);
    this._save({ teams });
  }

  // ---------- gameplan ----------

  async _setStatus(status) {
    await this._save({ status });
    getToastService().showToast(status === 'played'
      ? 'Gameplan moved to played games'
      : 'Gameplan opened again');
  }

  async _delete() {
    try {
      await api.deleteGameplan(this.groupId, this.planId);
      getToastService().showToast('Gameplan deleted');
      this.navigate(`/groups/${this.groupId}`);
    } catch (err) {
      getToastService().showToast(`Could not delete the gameplan: ${err.message}`, 'danger');
    }
  }

  // the photos are not saved in the gameplan -> take them from the group
  _teamsWithPhotos() {
    const photos = new Map(this._group.players.map(p => [p.id, p.photo]));
    return this._plan.teams.map(team => ({
      ...team,
      players: team.players.map(p => ({ ...p, photo: photos.get(p.id) ?? null }))
    }));
  }

  // ---------- render ----------

  _teamLabel(index) {
    const team = this._plan.teams[index];
    return html`<span class="color-dot" style="background-color: ${team.color}"></span>${team.name}`;
  }

  _renderGoalInput(game, index, field) {
    return html`
      <input type="number" min="0" class="form-control form-control-sm goal-input no-print"
             .value=${game[field] === null ? '' : String(game[field])}
             ?disabled=${game.finished}
             @change=${(e) => this._setGoals(index, field, e.target.value)} />
      <span class="print-only goal-print">${game[field] ?? ''}</span>
    `;
  }

  _renderGames() {
    const { gameDuration } = this._plan.settings;

    return html`
      <div class="table-responsive">
        <table class="table align-middle games-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Time</th>
              <th class="text-end">Team</th>
              <th class="text-center">Score</th>
              <th>Team</th>
              <th class="no-print"></th>
            </tr>
          </thead>
          <tbody>
            ${this._plan.games.map((game, index) => html`
              <tr class="${game.finished ? 'finished' : ''}">
                <td>${game.number}</td>
                <td class="text-nowrap">${formatMinute(game.startMinute)} – ${formatMinute(game.startMinute + gameDuration)}</td>
                <td class="text-end text-nowrap">${this._teamLabel(game.teamA)}</td>
                <td>
                  <div class="score">
                    ${this._renderGoalInput(game, index, 'goalsA')}
                    <span>:</span>
                    ${this._renderGoalInput(game, index, 'goalsB')}
                  </div>
                </td>
                <td class="text-nowrap">${this._teamLabel(game.teamB)}</td>
                <td class="no-print text-end">
                  ${game.finished
                    ? html`<button class="btn btn-sm btn-outline-secondary" @click=${() => this._finishGame(index, false)}>Edit</button>`
                    : html`<button class="btn btn-sm btn-success" @click=${() => this._finishGame(index, true)}>Finish</button>`}
                </td>
              </tr>
            `)}
          </tbody>
        </table>
      </div>
    `;
  }

  _renderStandings() {
    const rows = standings(this._plan);

    return html`
      <div class="table-responsive">
        <table class="table table-sm align-middle standings-table">
          <thead>
            <tr>
              <th>#</th><th>Team</th>
              <th class="text-center" title="Played">P</th>
              <th class="text-center" title="Won">W</th>
              <th class="text-center" title="Draw">D</th>
              <th class="text-center" title="Lost">L</th>
              <th class="text-center">Goals</th>
              <th class="text-center">Pts</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map((row, i) => html`
              <tr>
                <td>${i + 1}</td>
                <td class="text-nowrap">${this._teamLabel(row.index)}</td>
                <td class="text-center">${row.played}</td>
                <td class="text-center">${row.won}</td>
                <td class="text-center">${row.draw}</td>
                <td class="text-center">${row.lost}</td>
                <td class="text-center">${row.goalsFor}:${row.goalsAgainst}</td>
                <td class="text-center fw-bold">${row.points}</td>
              </tr>
            `)}
          </tbody>
        </table>
      </div>
    `;
  }

  render() {
    if (!this._plan) {
      return html`<div class="spinner-border text-secondary" role="status"></div>`;
    }

    const plan = this._plan;
    const played = plan.status === 'played';
    const allFinished = plan.games.length > 0 && plan.games.every(g => g.finished);
    const teams = this._teamsWithPhotos();
    const date = new Date(plan.createdAt).toLocaleString('de-AT', { dateStyle: 'full', timeStyle: 'short' });

    return html`
      <a class="back-link no-print" href="/groups/${this.groupId}">&larr; ${this._group.name}</a>

      <div class="header">
        <div>
          <h1 class="mb-0">Gameplan ${played ? html`<span class="badge text-bg-success fs-6 align-middle">played</span>` : ''}</h1>
          <p class="text-body-secondary mb-0">${this._group.name} · ${date}</p>
          <p class="text-body-secondary mb-0 small">
            ${plan.teams.length} teams · ${plan.games.length} games à ${plan.settings.gameDuration} min
            · ${plan.settings.breakDuration} min break
          </p>
        </div>

        <div class="d-flex gap-2 flex-wrap no-print">
          <button class="btn btn-outline-secondary" @click=${() => window.print()}>Print</button>
          ${played
            ? html`<button class="btn btn-outline-primary" @click=${() => this._setStatus('open')}>Reopen</button>`
            : html`<button class="btn ${allFinished ? 'btn-success' : 'btn-outline-success'}"
                           @click=${() => this._setStatus('played')}>Mark as played</button>`}
        </div>
      </div>

      ${allFinished && !played
        ? html`<div class="alert alert-success no-print">All games are finished. Mark the gameplan as played to move it to 'Played Games'.</div>`
        : ''}

      <section class="mb-4">
        <h2 class="h4">Teams</h2>
        <div class="teams-grid" @player-move=${this._onPlayerMove}>
          ${teams.map((team, i) => html`
            <team-column ?editable=${!played} .team=${team} .teamIndex=${i} .teamNames=${plan.teams.map(t => t.name)}></team-column>
          `)}
        </div>
      </section>

      <div class="row g-4">
        <section class="col-12 col-xl-8">
          <h2 class="h4">Games</h2>
          ${this._renderGames()}
        </section>

        <section class="col-12 col-xl-4">
          <h2 class="h4">Table</h2>
          ${this._renderStandings()}
        </section>
      </div>

      <div class="danger-zone no-print">
        ${this._confirmDelete
          ? html`
            <span>Delete this gameplan?</span>
            <button class="btn btn-sm btn-danger" @click=${this._delete}>Yes, delete</button>
            <button class="btn btn-sm btn-outline-secondary" @click=${() => this._confirmDelete = false}>No</button>`
          : html`<button class="btn btn-sm btn-outline-danger" @click=${() => this._confirmDelete = true}>Delete Gameplan</button>`}
      </div>
    `;
  }
}

customElements.define('gameplan-view', GameplanView);
