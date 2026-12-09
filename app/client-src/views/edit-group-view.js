import { html, unsafeCSS } from 'lit';

// styles
import editGroupViewCSS from '../styles/views/edit-group-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { controlInputText } from '../services/validation-service.js';

// REQ05 + REQ06
class EditGroupView extends BSLitElement {
    static styles = [
        super.styles,
        unsafeCSS(editGroupViewCSS)
    ];

    static properties = {
        groupId: { type: String },
        _group: { state: true },
        _error: { state: true },
        _confirmDelete: { state: true }
    };

    constructor() {
        super();
        this.groupId = '';
        this._group = null;
        this._error = '';
        this._confirmDelete = false;
    }

    updated(changed) {
        if (changed.has('groupId') && this.groupId) {
            api.getGroup(this.groupId)
            .then(group => this._group = group)
            .catch(err => getToastService().showToast(`Could not load the group: ${err.message}`, 'danger'));
        }
    }

    async _save(event) {
        event.preventDefault();

        const name = this.renderRoot.getElementById('input-group-name').value.trim();
        const err = controlInputText(name, 'Group Name');
        if (err) {
            this._error = err;
            return;
        }

        try {
            await api.updateGroup(this.groupId, name);
            getToastService().showToast('Group saved');
            this.navigate(`/groups/${this.groupId}`);
        } catch (error) {
            getToastService().showToast(`Could not save the group: ${error.message}`, 'danger');
        }
    }

    async _delete() {
        try {
            await api.deleteGroup(this.groupId);
            getToastService().showToast(`Group '${this._group.name}' deleted`);
            this.navigate('/');
        } catch (error) {
            getToastService().showToast(`Could not delete the group: ${error.message}`, 'danger');
        }
    }

    render() {
        if (!this._group) {
            return html`<div class="spinner-border text-secondary" role="status"></div>`;
        }

        return html`
            <h1>Edit Group</h1>

            <form class="card form-card mb-4" @submit=${this._save}>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label" for="input-group-name">Group Name</label>
                        <input type="text"
                               class="form-control ${this._error ? 'is-invalid' : ''}"
                               id="input-group-name"
                               .value=${this._group.name} />
                        <div class="invalid-feedback">${this._error}</div>
                    </div>
                    <div class="d-flex gap-2">
                        <button type="submit" class="btn btn-primary">Save</button>
                        <a class="btn btn-outline-secondary" href="/groups/${this.groupId}">Cancel</a>
                    </div>
                </div>
            </form>

            <div class="card form-card border-danger">
                <div class="card-body">
                    <h5 class="card-title text-danger">Delete Group</h5>
                    <p class="card-text">
                        Deletes the group with all ${this._group.players.length} players
                        and ${this._group.gameplans.length} gameplans. This can not be undone.
                    </p>

                    ${this._confirmDelete
                        ? html`
                            <div class="d-flex gap-2 align-items-center flex-wrap">
                                <strong>Are you sure?</strong>
                                <button class="btn btn-danger" @click=${this._delete}>Yes, delete</button>
                                <button class="btn btn-outline-secondary" @click=${() => this._confirmDelete = false}>No</button>
                            </div>`
                        : html`<button class="btn btn-outline-danger" @click=${() => this._confirmDelete = true}>Delete Group</button>`}
                </div>
            </div>
        `;
    }
}

customElements.define('edit-group-view', EditGroupView);
