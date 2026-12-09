import { LitElement } from 'lit';
import bootstrapCSS from "bootstrap/dist/css/bootstrap.min.css?inline";

const bootstrapSheet = new CSSStyleSheet();
bootstrapSheet.replaceSync(bootstrapCSS);

export class BSLitElement extends LitElement {
  static styles = [bootstrapSheet];
  static properties = {
    _lastSite : { state : false },
    _newSite : { state : false }
  }

  /**
   * Navigates to a other site without reloading the whole page.
   * The router (in main.js) listens to 'popstate' and renders the new view.
   */
  navigate (goTo) {
    window.history.pushState({}, '', goTo);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }

  updateSite (whereAt, goTo) {
    this._lastSite = whereAt;
    this._newSite = goTo;
    this.navigate(goTo);
    return;
  }

  /**
   * Goes back to the last site. If there is no history (e.g. link opened
   * directly) it goes to the given fallback.
   */
  oldSite (fallback = '/') {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      this.navigate(fallback);
    }
    return;
  }

  constructor () {
    super();
    this._lastSite = '/';
    this._newSite = '/';
  }
}
