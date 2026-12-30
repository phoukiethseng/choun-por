const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read that file. Please try again.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('That image could not be opened. Try a JPG, PNG or WebP file.'));
    image.src = src;
  });
}

async function optimizeImage(
  file: File,
  options: { maxSize: number; mime: 'image/jpeg' | 'image/png'; quality?: number },
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPG, PNG, WebP or SVG).');
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error('That image is larger than 12 MB. Please choose a smaller file.');
  }

  // Vector logos can be embedded as-is; they stay crisp at every export size.
  if (file.type === 'image/svg+xml') {
    if (file.size > 2 * 1024 * 1024) {
      throw new Error('SVG files need to be smaller than 2 MB.');
    }
    return readFileAsDataUrl(file);
  }

  const dataUrl = await readFileAsDataUrl(file);
  const image = await loadImage(dataUrl);
  const largestSide = Math.max(image.naturalWidth || image.width, image.naturalHeight || image.height);
  if (!largestSide) throw new Error('That image appears to be empty.');

  const scale = Math.min(1, options.maxSize / largestSide);
  const width = Math.max(1, Math.round((image.naturalWidth || image.width) * scale));
  const height = Math.max(1, Math.round((image.naturalHeight || image.height) * scale));

  // Small images that already fit can be used directly.
  if (scale === 1 && file.size < 900 * 1024) return dataUrl;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return dataUrl;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  if (options.mime === 'image/jpeg') {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(image, 0, 0, width, height);
  return canvas.toDataURL(options.mime, options.quality ?? 0.9);
}

export function preparePortrait(file: File): Promise<string> {
  return optimizeImage(file, { maxSize: 1600, mime: 'image/jpeg', quality: 0.9 });
}

export function prepareLogo(file: File): Promise<string> {
  return optimizeImage(file, { maxSize: 640, mime: 'image/png' });
}
