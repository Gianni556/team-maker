import { html, unsafeCSS } from 'lit';

// styles
import createGameplanViewCSS from '../styles/views/create-gameplan-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// components
import '../components/player-card.js';
import '../components/team-column.js';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { DEFAULT_SETTINGS, makeTeams, makeGames, numberOfGames } from '../services/team-service.js';

const STEPS = ['Players', 'Settings', 'Teams'];

const SETTING_FIELDS = [
  { key: 'numberOfTeams', label: 'Number of teams', min: 2, max: 8 },
  { key: 'playersPerTeam', label: 'Players per team (excluding goalkeeper)', min: 1, max: 20 },
  { key: 'gameDuration', label: 'Duration of one game (min)', min: 1, max: 120 },
  { key: 'totalDuration', label: 'Total time of all games (min)', min: 1, max: 600 },
  { key: 'breakDuration', label: 'Time between two games (min)', min: 0, max: 60 }
];

/**
 * REQ03: 1. choose players -> 2. settings -> 3. teams (drag and drop) -> gameplan
 */
class CreateGameplanView extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(createGameplanViewCSS)
  ];

  static properties = {
    groupId: { type: String },
    _group: { state: true },
    _step: { state: true },
    _selectedIds: { state: true },
    _settings: { state: true },
    _teams: { state: true },
    _saving: { state: true }
  };

  constructor() {
    super();
    this.groupId = '';
    this._group = null;
    this._step = 0;
    this._selectedIds = new Set();
    this._settings = { ...DEFAULT_SETTINGS };
    this._teams = [];
    this._saving = false;
  }

  updated(changed) {
    if (changed.has('groupId') && this.groupId) {
      api.getGroup(this.groupId)
      .then(group => {
        this._group = group;
        // by default everyone participates
        this._selectedIds = new Set(group.players.map(p => p.id));
        if (group.lastSettings) this._settings = { ...group.lastSettings };
      })
      .catch(err => {
        getToastService().showToast(`Could not load the group: ${err.message}`, 'danger');
        this.navigate('/');
      });
    }
  }

  get _selectedPlayers() {
    return this._group.players.filter(p => this._selectedIds.has(p.id));
  }

  // ---------- step 1: players ----------

  _togglePlayer(id) {
    const selected = new Set(this._selectedIds);
    selected.has(id) ? selected.delete(id) : selected.add(id);
    this._selectedIds = selected;
  }

  _selectAll(all) {
    this._selectedIds = new Set(all ? this._group.players.map(p => p.id) : []);
  }

  _renderPlayersStep() {
    const players = [...this._group.players].sort((a, b) => a.name.localeCompare(b.name));

    return html`
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <p class="mb-0">Who is participating? <strong>${this._selectedIds.size}</strong> of ${players.length} selected.</p>
        <div class="d-flex gap-2">
          <button class="btn btn-sm btn-outline-secondary" @click=${() => this._selectAll(true)}>Select all</button>
          <button class="btn btn-sm btn-outline-secondary" @click=${() => this._selectAll(false)}>Select none</button>
        </div>
      </div>

      <div class="player-grid mb-4">
        ${players.map(player => html`
          <label class="player-option ${this._selectedIds.has(player.id) ? 'selected' : ''}">
            <input class="form-check-input" type="checkbox"
                   .checked=${this._selectedIds.has(player.id)}
                   @change=${() => this._togglePlayer(player.id)} />
            <player-card compact .player=${player}></player-card>
          </label>
        `)}
      </div>

      <div class="d-flex gap-2">
        <a class="btn btn-outline-secondary" href="/groups/${this.groupId}">Cancel</a>
        <button class="btn btn-primary" ?disabled=${this._selectedIds.size < 2}
                @click=${() => this._step = 1}>Next</button>
      </div>
    `;
  }

  // ---------- step 2: settings ----------

  _setSetting(key, value) {
    this._settings = { ...this._settings, [key]: Number(value) };
  }

  // REQ10
  _useLastSettings() {
    this._settings = { ...this._group.lastSettings };
    getToastService().showToast('Last settings loaded', 'info');
  }

  _settingsError() {
    for (const field of SETTING_FIELDS) {
      const value = this._settings[field.key];
      if (!Number.isInteger(value) || value < field.min || value > field.max) {
        return `${field.label} has to be between ${field.min} and ${field.max}.`;
      }
    }
    if (this._settings.numberOfTeams > this._selectedIds.size) {
      return `You need at least ${this._settings.numberOfTeams} players for ${this._settings.numberOfTeams} teams.`;
    }
    if (numberOfGames(this._settings) === 0) {
      return 'The total time is too short for one game.';
    }
    return '';
  }

  _renderWarnings() {
    const players = this._selectedPlayers;
    const goalkeepers = players.filter(p => p.goalkeeperOnly).length;
    const fieldPlayers = players.length - goalkeepers;
    const { numberOfTeams, playersPerTeam } = this._settings;
    const needed = numberOfTeams * playersPerTeam;
    const warnings = [];

    if (fieldPlayers < needed) {
      warnings.push(html`
        <div class="alert alert-warning py-2">
          Not enough players: ${needed} field players are needed (${numberOfTeams} × ${playersPerTeam}),
          but only ${fieldPlayers} are selected. The plan can still be made, some teams will have fewer players.
        </div>`);
    } else if (fieldPlayers > needed) {
      warnings.push(html`
        <div class="alert alert-info py-2">
          ${fieldPlayers - needed} more field players than needed. They will be split onto the teams as substitutes.
        </div>`);
    }

    if (goalkeepers > 0 && goalkeepers < numberOfTeams) {
      warnings.push(html`
        <div class="alert alert-info py-2">
          Only ${goalkeepers} goalkeeper${goalkeepers === 1 ? '' : 's'} for ${numberOfTeams} teams.
          The other teams need a field player in the goal.
        </div>`);
    }

    return warnings;
  }

  _renderSettingsStep() {
    const error = this._settingsError();
    const games = numberOfGames(this._settings);

    return html`
      <div class="card settings-card mb-3">
        <div class="card-body">
          <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
            <h2 class="h5 mb-0">Settings</h2>
            <button class="btn btn-sm btn-outline-primary"
                    ?disabled=${!this._group.lastSettings}
                    title=${this._group.lastSettings ? '' : 'There is no gameplan yet'}
                    @click=${this._useLastSettings}>Use last settings</button>
          </div>

          ${SETTING_FIELDS.map(field => html`
            <div class="row mb-2 align-items-center">
              <label class="col-8 col-form-label" for="setting-${field.key}">${field.label}</label>
              <div class="col-4">
                <input type="number" class="form-control" id="setting-${field.key}"
                       min=${field.min} max=${field.max}
                       .value=${String(this._settings[field.key])}
                       @input=${(e) => this._setSetting(field.key, e.target.value)} />
              </div>
            </div>
          `)}

          <p class="mb-0 mt-3 text-body-secondary">
            → <strong>${games}</strong> games fit into ${this._settings.totalDuration} min.
          </p>
        </div>
      </div>

      ${error ? html`<div class="alert alert-danger py-2">${error}</div>` : this._renderWarnings()}

      <div class="d-flex gap-2">
        <button class="btn btn-outline-secondary" @click=${() => this._step = 0}>Back</button>
        <button class="btn btn-primary" ?disabled=${Boolean(error)} @click=${this._createTeams}>Create Teams</button>
      </div>
    `;
  }

  // ---------- step 3: teams ----------

  _createTeams() {
    // photos are not saved in the gameplan (too much data), the gameplan view gets them from the group
    const players = this._selectedPlayers.map(({ photo, ...rest }) => rest);
    this._teams = makeTeams(players, this._settings.numberOfTeams);
    this._step = 2;
  }

  _onPlayerMove(event) {
    const { playerId, toTeam } = event.detail;
    const fromTeam = this._teams.findIndex(t => t.players.some(p => p.id === playerId));
    if (fromTeam === -1 || fromTeam === toTeam) return;

    const teams = this._teams.map(t => ({ ...t, players: [...t.players] }));
    const index = teams[fromTeam].players.findIndex(p => p.id === playerId);
    const [player] = teams[fromTeam].players.splice(index, 1);
    teams[toTeam].players.push(player);
    this._teams = teams;
  }

  async _createGameplan() {
    this._saving = true;
    const gameplan = {
      settings: this._settings,
      teams: this._teams,
      games: makeGames(this._teams.length, this._settings)
    };

    try {
      const saved = await api.createGameplan(this.groupId, gameplan);
      getToastService().showToast('Gameplan created');
      this.navigate(`/groups/${this.groupId}/gameplans/${saved.id}`);
    } catch (err) {
      getToastService().showToast(`Could not save the gameplan: ${err.message}`, 'danger');
    } finally {
      this._saving = false;
    }
  }

  _renderTeamsStep() {
    const teamNames = this._teams.map(t => t.name);

    return html`
      <p class="text-body-secondary">
        The teams are balanced by the skills of the players. Move players with drag and drop
        (or the select on the phone) if you want to change something.
      </p>

      <div class="teams-grid mb-4" @player-move=${this._onPlayerMove}>
        ${this._teams.map((team, i) => html`
          <team-column editable .team=${team} .teamIndex=${i} .teamNames=${teamNames}></team-column>
        `)}
      </div>

      <div class="d-flex gap-2 flex-wrap">
        <button class="btn btn-outline-secondary" @click=${() => this._step = 1}>Back</button>
        <button class="btn btn-outline-primary" @click=${this._createTeams}>Shuffle again</button>
        <button class="btn btn-success" ?disabled=${this._saving} @click=${this._createGameplan}>
          Create Gameplan
        </button>
      </div>
    `;
  }

  _renderSteps() {
    return html`
      <ol class="steps">
        ${STEPS.map((name, i) => html`
          <li class="${i === this._step ? 'active' : ''} ${i < this._step ? 'done' : ''}">
            <span class="step-number">${i + 1}</span> ${name}
          </li>
        `)}
      </ol>
    `;
  }

  render() {
    if (!this._group) {
      return html`<div class="spinner-border text-secondary" role="status"></div>`;
    }

    const steps = [
      () => this._renderPlayersStep(),
      () => this._renderSettingsStep(),
      () => this._renderTeamsStep()
    ];

    return html`
      <a class="back-link" href="/groups/${this.groupId}">&larr; ${this._group.name}</a>
      <h1>Create Gameplan</h1>
      ${this._renderSteps()}
      ${steps[this._step]()}
    `;
  }
}

customElements.define('create-gameplan-view', CreateGameplanView);
