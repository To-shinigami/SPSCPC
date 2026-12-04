const PLACEHOLDER_REGEX = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_PLACEHOLDER_LENGTH = 3000;

/**
 * Generates a tiny low-resolution JPEG/WebP data URL (~24px wide, < 1.5 KB)
 * for instant progressive blur-up placeholders in the gallery.
 */
export async function generateLowResPlaceholder(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) return '';

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
    };

    img.onload = () => {
      try {
        const targetWidth = 24;
        const aspect = img.naturalHeight > 0 ? img.naturalHeight / img.naturalWidth : 0.75;
        const targetHeight = Math.max(12, Math.min(36, Math.round(targetWidth * aspect)));

        const canvas = document.createElement('canvas');
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          cleanup();
          resolve('');
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'medium';
        ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

        let dataUrl = canvas.toDataURL('image/jpeg', 0.45);
        if (dataUrl.length > MAX_PLACEHOLDER_LENGTH) {
          dataUrl = canvas.toDataURL('image/jpeg', 0.25);
        }

        cleanup();
        if (dataUrl.length <= MAX_PLACEHOLDER_LENGTH && PLACEHOLDER_REGEX.test(dataUrl)) {
          resolve(dataUrl);
        } else {
          resolve('');
        }
      } catch {
        cleanup();
        resolve('');
      }
    };

    img.onerror = () => {
      cleanup();
      resolve('');
    };

    img.src = objectUrl;
  });
}
