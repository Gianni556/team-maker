import {html,css} from 'lit';

//base
import { BSLitElement } from '../base/bs-lit-element';

class GroupContainer extends BSLitElement {
    static styles = [
        super.styles,
        css`
        
        `
    ];

    static properties = {
        groupId: {type : Number},
        name: {type: String},
        numberPeopleInIt: {type: Number}
    }

    constructor() {
        super();

        this.groupId = 0;
        this.name = "ERROR";
        this.numberPeopleInIt = 999;
    }

    render() {
        return html`
            <div id="group-container-${this.groupId}">
                <p>${this.name}</p>
                <p>${this.numberPeopleInIt} in this group</p>
            </div>
        `;
    }
}

customElements.define('group-container', GroupContainer);