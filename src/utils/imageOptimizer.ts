/**
 * Optimizes an uploaded image file in the browser by scaling down oversized dimensions
 * and converting to lightweight WebP before upload.
 */
export async function optimizeImageToWebp(
  file: File,
  maxDimension = 1600,
  quality = 0.84
): Promise<File> {
  if (
    !file.type.startsWith('image/') ||
    file.type === 'image/svg+xml' ||
    file.type === 'image/gif'
  ) {
    return file;
  }

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);

    const webpBlob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob((blob) => resolve(blob), 'image/webp', quality)
    );
    if (!webpBlob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'asset';
    return new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
}
