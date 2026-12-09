import { html, unsafeCSS } from 'lit';

// styles
import playerFormViewCSS from '../styles/views/player-form-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { controlInputText } from '../services/validation-service.js';
import { resizeImage } from '../services/image-service.js';

/**
 * REQ02 (create) and REQ08 (edit) a player.
 * If playerId is set the view is in edit mode.
 */
class PlayerFormView extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(playerFormViewCSS)
  ];

  static properties = {
    groupId: { type: String },
    playerId: { type: String },
    _player: { state: true },
    _loaded: { state: true },
    _error: { state: true },
    _saving: { state: true },
    _confirmDelete: { state: true }
  };

  constructor() {
    super();
    this.groupId = '';
    this.playerId = '';
    this._player = this._emptyPlayer();
    this._loaded = false;
    this._error = '';
    this._saving = false;
    this._confirmDelete = false;
  }

  _emptyPlayer() {
    return {
      name: '',
      skills: { offense: 5, defense: 5 },
      goalkeeperOnly: false,
      photo: null
    };
  }

  get _isEdit() {
    return Boolean(this.playerId);
  }

  updated(changed) {
    if ((changed.has('groupId') || changed.has('playerId')) && this.groupId) {
      this._load();
    }
  }

  async _load() {
    if (!this._isEdit) {
      this._player = this._emptyPlayer();
      this._loaded = true;
      return;
    }

    try {
      const group = await api.getGroup(this.groupId);
      const player = group.players.find(p => p.id === this.playerId);
      if (!player) throw new Error('Player not found');
      this._player = structuredClone(player);
      this._loaded = true;
    } catch (err) {
      getToastService().showToast(`Could not load the player: ${err.message}`, 'danger');
      this.navigate(`/groups/${this.groupId}`);
    }
  }

  _setSkill(skill, value) {
    this._player = {
      ...this._player,
      skills: { ...this._player.skills, [skill]: Number(value) }
    };
  }

  async _onPhotoChosen(event) {
    const file = event.target.files[0];
    event.target.value = ''; // so the same file can be chosen again
    if (!file) return;

    try {
      const photo = await resizeImage(file);
      this._player = { ...this._player, photo };
    } catch (err) {
      getToastService().showToast(err.message, 'danger');
    }
  }

  async _save(event) {
    event.preventDefault();

    const name = this._player.name.trim();
    const err = controlInputText(name, 'Name');
    if (err) {
      this._error = err;
      return;
    }
    this._error = '';
    this._saving = true;

    const player = { ...this._player, name };

    try {
      if (this._isEdit) {
        await api.updatePlayer(this.groupId, this.playerId, player);
        getToastService().showToast(`${name} saved`);
      } else {
        await api.createPlayer(this.groupId, player);
        getToastService().showToast(`${name} added`);
      }
      this.navigate(`/groups/${this.groupId}`);
    } catch (error) {
      getToastService().showToast(`Could not save the player: ${error.message}`, 'danger');
    } finally {
      this._saving = false;
    }
  }

  // REQ07
  async _delete() {
    try {
      await api.deletePlayer(this.groupId, this.playerId);
      getToastService().showToast(`${this._player.name} deleted`);
      this.navigate(`/groups/${this.groupId}`);
    } catch (error) {
      getToastService().showToast(`Could not delete the player: ${error.message}`, 'danger');
    }
  }

  _renderSkill(skill, label) {
    const value = this._player.skills[skill];
    return html`
      <div class="mb-3">
        <label class="form-label d-flex justify-content-between" for="input-${skill}">
          <span>${label}</span>
          <span class="skill-value">${value}</span>
        </label>
        <input type="range" class="form-range" id="input-${skill}"
               min="1" max="10" step="1"
               .value=${String(value)}
               @input=${(e) => this._setSkill(skill, e.target.value)} />
        <div class="d-flex justify-content-between small text-body-secondary">
          <span>1 (bad)</span><span>10 (good)</span>
        </div>
      </div>
    `;
  }

  render() {
    if (!this._loaded) {
      return html`<div class="spinner-border text-secondary" role="status"></div>`;
    }

    const player = this._player;

    return html`
      <a class="back-link" href="/groups/${this.groupId}">&larr; Back to group</a>
      <h1>${this._isEdit ? 'Edit Player' : 'Add Player'}</h1>

      <form class="card form-card" @submit=${this._save}>
        <div class="card-body">

          <div class="photo-row mb-3">
            ${player.photo
              ? html`<img class="photo" src=${player.photo} alt="Photo" />`
              : html`<div class="photo photo-empty">No photo</div>`}

            <div class="d-flex flex-column gap-2">
              <label class="btn btn-sm btn-outline-primary mb-0">
                Choose from gallery
                <input type="file" accept="image/*" hidden @change=${this._onPhotoChosen} />
              </label>
              <label class="btn btn-sm btn-outline-primary mb-0">
                Take photo
                <input type="file" accept="image/*" capture="environment" hidden @change=${this._onPhotoChosen} />
              </label>
              ${player.photo
                ? html`<button type="button" class="btn btn-sm btn-outline-danger"
                               @click=${() => this._player = { ...this._player, photo: null }}>Remove photo</button>`
                : ''}
            </div>
          </div>

          <div class="mb-3">
            <label class="form-label" for="input-name">Name</label>
            <input type="text" id="input-name"
                   class="form-control ${this._error ? 'is-invalid' : ''}"
                   placeholder="Max Mustermann"
                   .value=${player.name}
                   @input=${(e) => this._player = { ...this._player, name: e.target.value }} />
            <div class="invalid-feedback">${this._error}</div>
          </div>

          ${this._renderSkill('offense', 'Offense')}
          ${this._renderSkill('defense', 'Defense')}

          <div class="form-check form-switch mb-4">
            <input class="form-check-input" type="checkbox" role="switch" id="input-goalkeeper"
                   .checked=${player.goalkeeperOnly}
                   @change=${(e) => this._player = { ...this._player, goalkeeperOnly: e.target.checked }} />
            <label class="form-check-label" for="input-goalkeeper">Can only play goalkeeper</label>
          </div>

          <div class="d-flex gap-2 flex-wrap">
            <button type="submit" class="btn btn-primary" ?disabled=${this._saving}>
              ${this._isEdit ? 'Save' : 'Add Player'}
            </button>
            <a class="btn btn-outline-secondary" href="/groups/${this.groupId}">Cancel</a>

            ${this._isEdit ? html`
              <div class="ms-auto d-flex gap-2 align-items-center">
                ${this._confirmDelete
                  ? html`
                    <span>Sure?</span>
                    <button type="button" class="btn btn-danger" @click=${this._delete}>Yes, delete</button>
                    <button type="button" class="btn btn-outline-secondary" @click=${() => this._confirmDelete = false}>No</button>`
                  : html`<button type="button" class="btn btn-outline-danger" @click=${() => this._confirmDelete = true}>Delete Player</button>`}
              </div>
            ` : ''}
          </div>
        </div>
      </form>
    `;
  }
}

customElements.define('player-form-view', PlayerFormView);
