import { html, unsafeCSS } from 'lit';

// styles
import homeViewCSS from '../styles/views/home-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// components
import '../components/group-container.js';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { createDemoGroup } from '../services/demo-service.js';


class HomeView extends BSLitElement {
  static styles = [
    super.styles,
    unsafeCSS(homeViewCSS)
  ];

  static properties = {
    _groups: { state: true },
    _loading: { state: true },
    _creatingDemo: { state: true }
  };

  constructor() {
    super();
    this._groups = [];
    this._loading = true;
    this._creatingDemo = false;
  }

  async _createDemoGroup() {
    this._creatingDemo = true;
    try {
      const group = await createDemoGroup();
      getToastService().showToast(`Group '${group.name}' with 20 players created`);
      this.renderGroups();
    } catch (err) {
      getToastService().showToast(`Could not create the demo group: ${err.message}`, 'danger');
    } finally {
      this._creatingDemo = false;
    }
  }

  firstUpdated() {
    this.renderGroups();
  }

  renderGroups() {
    api.getAllGroups()
    .then(jsonGroups => this._groups = jsonGroups)
    .catch(err => {
      console.error('Something went wrong: ' + err);
      getToastService().showToast(`Could not load the groups: ${err.message}`, 'danger');
    })
    .finally(() => this._loading = false);
  }

  _renderGroups() {
    if (this._loading) {
      return html`<div class="spinner-border text-secondary" role="status"></div>`;
    }

    if (this._groups.length === 0) {
      return html`
        <div class="empty text-body-secondary">
          <p>There are no groups yet.</p>
          <a class="btn btn-primary" href="/createGroup">Create your first group</a>
        </div>
      `;
    }

    return html`
      <div id="groups-container" class="groups-grid">
        ${this._groups.map(group => html`
          <group-container
            .groupId=${group.id}
            .name=${group.name}
            .numberPeopleInIt=${group.numberPeopleInIt}
            .numberOpenGameplans=${group.numberOpenGameplans}>
          </group-container>
        `)}
      </div>
    `;
  }

  render() {
    return html`
      <div class="header">
        <div>
          <h1>Home</h1>
          <p class="text-body-secondary mb-0">Welcome to Team Maker</p>
        </div>
        <div class="d-flex gap-2 flex-wrap">
          <button class="btn btn-outline-secondary" ?disabled=${this._creatingDemo} @click=${this._createDemoGroup}>
            ${this._creatingDemo
              ? html`<span class="spinner-border spinner-border-sm me-1"></span> Creating...`
              : 'Create Fusball01 (20 players)'}
          </button>
          <a class="btn btn-primary" href="/createGroup">+ Create Group</a>
        </div>
      </div>

      ${this._renderGroups()}
    `;
  }
}

customElements.define('home-view', HomeView);
