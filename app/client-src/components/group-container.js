import { html, unsafeCSS } from 'lit';

// styles
import groupContainerCSS from '../styles/components/group-container.css?inline';

//base
import { BSLitElement } from '../base/bs-lit-element';

class GroupContainer extends BSLitElement {
    static styles = [
        super.styles,
        unsafeCSS(groupContainerCSS)
    ];

    static properties = {
        groupId: {type : String},
        name: {type: String},
        numberPeopleInIt: {type: Number},
        numberOpenGameplans: {type: Number}
    }

    constructor() {
        super();

        this.groupId = '';
        this.name = "ERROR";
        this.numberPeopleInIt = 999;
        this.numberOpenGameplans = 0;
    }

    render() {
        return html`
            <a class="card group-card h-100" id="group-container-${this.groupId}" href="/groups/${this.groupId}">
                <div class="card-body">
                    <h5 class="card-title">${this.name}</h5>
                    <p class="card-text text-body-secondary mb-0">
                        ${this.numberPeopleInIt} ${this.numberPeopleInIt === 1 ? 'person' : 'people'} in this group
                    </p>
                    ${this.numberOpenGameplans > 0
                        ? html`<span class="badge text-bg-primary mt-2">${this.numberOpenGameplans} open gameplan${this.numberOpenGameplans === 1 ? '' : 's'}</span>`
                        : ''}
                </div>
            </a>
        `;
    }
}

customElements.define('group-container', GroupContainer);
