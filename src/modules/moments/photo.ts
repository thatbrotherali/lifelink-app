/** Drawn again, so that the place where it was taken and other hidden details are left behind. */
const SIDE = 1280;
export async function smallPhoto(file: Blob): Promise<string | undefined> {
  if (!/^image\/(jpeg|png|webp|heic|heif)$/.test(file.type)) return undefined;
  try {
    const picture = await createImageBitmap(file, { imageOrientation: 'from-image' });
    const scale = Math.min(1, SIDE / Math.max(picture.width, picture.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    canvas.getContext('2d')!.drawImage(picture, 0, 0, canvas.width, canvas.height);
    picture.close();
    return canvas.toDataURL('image/jpeg', 0.8);
  } catch {
    return undefined;
  }
}
