import './styles/styles.css';

import { html, unsafeCSS } from 'lit';
import { Router } from '@lit-labs/router';

import 'bootstrap/dist/js/bootstrap.bundle.min.js';

// styles
import mainViewCSS from './styles/main-view.css?inline';

// base
import { BSLitElement } from './base/bs-lit-element.js';

// components
import './components/toast-container.js';

// views
import './views/home-view.js';
import './views/about-view.js';
import './views/create-group-view.js';
import './views/edit-group-view.js';
import './views/group-view.js';
import './views/player-form-view.js';
import './views/create-gameplan-view.js';
import './views/gameplan-view.js';

import { createToastService } from './services/toast-service.js';

class MainView extends BSLitElement {

  static styles = [
    super.styles,
    unsafeCSS(mainViewCSS)
  ];

  static properties = {
    _menuOpen: { state: true }
  };

  // the order is important: 'new' has to be before ':planId'
  _router = new Router(this, [
    { path: '/', render: () => html`<home-view></home-view>` },
    { path: '/about', render: () => html`<about-view></about-view>` },
    { path: '/createGroup', render: () => html`<create-group-view></create-group-view>` },
    { path: '/groups/:groupId', render: ({ groupId }) => html`<group-view .groupId=${groupId}></group-view>` },
    { path: '/groups/:groupId/edit', render: ({ groupId }) => html`<edit-group-view .groupId=${groupId}></edit-group-view>` },
    { path: '/groups/:groupId/players/new', render: ({ groupId }) => html`<player-form-view .groupId=${groupId}></player-form-view>` },
    { path: '/groups/:groupId/players/:playerId/edit', render: ({ groupId, playerId }) => html`<player-form-view .groupId=${groupId} .playerId=${playerId}></player-form-view>` },
    { path: '/groups/:groupId/gameplans/new', render: ({ groupId }) => html`<create-gameplan-view .groupId=${groupId}></create-gameplan-view>` },
    { path: '/groups/:groupId/gameplans/:planId', render: ({ groupId, planId }) => html`<gameplan-view .groupId=${groupId} .planId=${planId}></gameplan-view>` },
    { path: '/*', render: () => html`<home-view></home-view>` }
  ]);

  constructor() {
    super();
    this._menuOpen = false;
  }

  firstUpdated() {
    const container = this.renderRoot.querySelector('#toastContainer01');
    createToastService(container);
  }

  _toggleMenu() {
    this._menuOpen = !this._menuOpen;
  }

  _closeMenu() {
    this._menuOpen = false;
  }

  render() {
    return html`
      <div class="app-layout">

        <div class="overlay ${this._menuOpen ? 'open' : ''}"
             @click=${this._closeMenu}></div>

        <nav class="sidebar ${this._menuOpen ? 'open' : ''}">
          <div class="sidebar-header">
            <h5>Team Maker</h5>
          </div>
          <!-- add <a> tag for new hamburger menue  -->
          <div class="sidebar-nav" @click=${this._closeMenu}>
            <a href="/">Home</a>
            <a href="/createGroup">Create Group</a>
            <a href="/about">About</a>
          </div>
        </nav>

        <div class="main">
          <div class="topbar">
            <button class="menu-btn" @click=${this._toggleMenu}>&#9776;</button>
            <strong>Team Maker</strong>
          </div>

          <div class="content">
            ${this._router.outlet()}
          </div>
        </div>

        <toast-container id="toastContainer01"></toast-container>

        <!-- <div class="footer">
          @ 2026 'Team Maker' from Gianni556 - All rights reserved
        </div> -->
      </div>
    `;
  }
}

customElements.define('main-view', MainView);
