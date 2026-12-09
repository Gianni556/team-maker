import { html, unsafeCSS } from 'lit';

// styles
import createGroupViewCSS from '../styles/views/create-group-view.css?inline';

// base
import { BSLitElement } from '../base/bs-lit-element';

// services
import { api } from '../services/api-service.js';
import { getToastService } from '../services/toast-service.js';
import { controlInputText } from '../services/validation-service.js';

class CreateGroup extends BSLitElement {
    static styles = [
        super.styles,
        unsafeCSS(createGroupViewCSS)
    ]

    static properties = {
        _error: { state: true },
        _saving: { state: true }
    }

    constructor() {
        super()
        this._error = '';
        this._saving = false;
    }

    async _createGroup(event) {
        event.preventDefault();

        let input = this.renderRoot.getElementById('input-group-name');
        let inputText = input.value.trim();
        let err = controlInputText(inputText, 'Group Name');

        if(err) {
            this._error = err;
            getToastService().showToast(err, 'danger');
            return;
        }

        this._error = '';
        this._saving = true;

        try {
            const group = await api.createGroup(inputText);
            getToastService().showToast(`Group '${group.name}' created`);

            // function from BSLitElement. Update the site and remembers the old
            this.updateSite('/createGroup', `/groups/${group.id}`);
        } catch (error) {
            getToastService().showToast(`Could not create the group: ${error.message}`, 'danger');
        } finally {
            this._saving = false;
        }
    }

    render() {
        return html`
            <h1>Create Group</h1>
            <p class="text-body-secondary">
                Create a group for everyone who could participate. The players are added afterwards.
            </p>

            <form class="card form-card" @submit=${this._createGroup}>
                <div class="card-body">
                    <div class="mb-3">
                        <label class="form-label" for="input-group-name">Group Name</label>
                        <input type="text"
                               class="form-control ${this._error ? 'is-invalid' : ''}"
                               id="input-group-name"
                               name="group-name"
                               placeholder="Volleyball hobby group"
                               autofocus />
                        <div class="invalid-feedback">${this._error}</div>
                    </div>

                    <div class="d-flex gap-2">
                        <button type="submit" class="btn btn-primary" ?disabled=${this._saving}>Create Group</button>
                        <button type="button" class="btn btn-outline-secondary" @click=${() => this.oldSite('/')}>Cancel</button>
                    </div>
                </div>
            </form>
        `;
    }
}

customElements.define('create-group-view', CreateGroup);
