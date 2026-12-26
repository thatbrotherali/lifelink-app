/** Only these are ever drawn. Others (SVG above all, which can carry code) are offered as files. */
export const SAFE_IMAGES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
const LONGEST_SIDE = 2048;

export interface Prepared {
  blob: Blob;
  width: number;
  height: number;
}

/**
 * Makes a photo smaller and removes hidden details such as where it was taken, by drawing it again.
 * Returns undefined when that is not possible (moving pictures, unknown formats): send it as a file.
 */
export async function preparePhoto(file: Blob): Promise<Prepared | undefined> {
  if (!SAFE_IMAGES.includes(file.type) || file.type === 'image/gif') return undefined;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    // PNG keeps see-through areas and sharp text; photographs become JPEG.
    const type = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, type, 0.85));
    return blob ? { blob, width: canvas.width, height: canvas.height } : undefined;
  } catch {
    return undefined;
  }
}
