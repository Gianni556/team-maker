import { html } from 'lit';

// base
import { BSLitElement } from '../base/bs-lit-element';

// components
import '../components/group-container.js';


class HomeView extends BSLitElement {
  firstUpdated() {
    this.renderGroups();
  }

  renderGroups() {
    this.getAllGroups()
    .then(jsonGroups => this.createGroups(jsonGroups))
    .catch(err => console.error('Something went wrong: '+err));
  }

  createGroups(groups) {
    let containerGroups = this.renderRoot.querySelector('#groups-container');

    for(const group of groups) {
      const groupElement = document.createElement('group-container');

      groupElement.groupId = group.id;
      groupElement.name = group.name;
      groupElement.numberPeopleInIt = group.numberPeopleInIt;

      containerGroups.appendChild(groupElement);
    }

    return containerGroups;
  }

  async getAllGroups() {
    const response = await fetch('http://localhost:8081/api/groups');
    if(!response.ok) 
      throw new Error('Server error: ' + response.status);
    
    const groups = await response.json();
    return groups;
  }

  render() {
    return html`
      <h1>Home</h1>
      <p>Welcome to Team Maker</p>

      <a href="/createGroup">Create Group</a>
      <div id="groups-container"></div>
    `;
  }
}

customElements.define('home-view', HomeView);