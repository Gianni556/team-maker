let toastService = null;

/**
 * type: 'success' | 'danger' | 'warning' | 'info'
 */
export function createToastService(container) {
  toastService = {
    showToast: (msg, type = 'success') => { container.addToast(msg, type) }
  };

  return toastService;
}

export function getToastService() {
  return Object.freeze(toastService);
}
