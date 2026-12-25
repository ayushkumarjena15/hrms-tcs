const MAX_LENGTH = 700000;

export const PICTURE_TYPES = 'image/png,image/jpeg,image/webp';

async function openPicture(file) {
  if (!PICTURE_TYPES.split(',').includes(file.type)) throw new Error('Please choose a PNG, JPG or WebP picture.');
  try {
    return await createImageBitmap(file);
  } catch {
    throw new Error('This picture could not be opened. Please choose another one.');
  }
}

/** A small square profile photo. Tall pictures are cut nearer to the top, where the face usually is. */
export async function readProfilePhoto(file) {
  const picture = await openPicture(file);
  const side = Math.min(picture.width, picture.height);
  const canvas = document.createElement('canvas');
  canvas.width = 400;
  canvas.height = 400;
  const context = canvas.getContext('2d');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, 400, 400);
  context.imageSmoothingQuality = 'high';
  context.drawImage(picture, (picture.width - side) / 2, (picture.height - side) / 4, side, side, 0, 0, 400, 400);
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** Shrinks a picture so that it is quick to send, but its text stays readable. */
export async function readScreenshot(file) {
  const picture = await openPicture(file);
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  for (const side of [1920, 1600, 1280, 960]) {
    const scale = Math.min(1, side / Math.max(picture.width, picture.height));
    canvas.width = Math.max(1, Math.round(picture.width * scale));
    canvas.height = Math.max(1, Math.round(picture.height * scale));
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(picture, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.88, 0.7]) {
      const data = canvas.toDataURL('image/jpeg', quality);
      if (data.length <= MAX_LENGTH) return data;
    }
  }
  throw new Error('This picture is too large. Please choose a smaller one.');
}
