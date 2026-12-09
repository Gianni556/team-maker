// same rule as in the backend (groups.handlers.js)
const NAME_REGEX = /^[a-zA-Z0-9äöüÄÖÜß ]+$/;

/**
 * Controls that a text only has letters, numbers and spaces.
 * @param {string} text
 * @param {string} fieldName shown in the error message
 * @returns {string|undefined} error message or undefined if everything is fine
 */
export function controlInputText(text, fieldName) {
  text = text.trim();

  if (text.length === 0) {
    return `The field ${fieldName} must not be empty.`;
  }

  // regex that controls that there are only letters A-Z, a-z (+ umlauts), numbers 0-9 and spaces
  if (!NAME_REGEX.test(text)) {
    return `Only letters, numbers and spaces are allowed in the field ${fieldName}.`;
  }
  return;
}
