/**
 * Reads a image file (from the gallery or the camera) and makes it small.
 * The result is a data url (jpeg) which can be saved directly in the json of the group.
 * @param {File} file
 * @param {number} maxSize max width/height in px
 * @returns {Promise<string>} data url
 */
export function resizeImage(file, maxSize = 256) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('The chosen file is not a image.'));
      return;
    }

    const url = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };

    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('The image could not be loaded.'));
    };

    img.src = url;
  });
}
