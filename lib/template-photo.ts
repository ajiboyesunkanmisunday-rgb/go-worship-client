/* Fits a chosen picture into what a template can carry: a JPEG of at most 200,000 characters. */

const LARGEST_DATA_URL = 200_000;
const LARGEST_FILE = 15 * 1024 * 1024;
const WIDTHS = [1600, 1280, 1024, 800, 640];
const QUALITIES = [0.82, 0.7, 0.58];

export async function toTemplatePhoto(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error('Choose a JPEG, PNG or WebP picture.');
  if (file.size > LARGEST_FILE) throw new Error('Choose a picture smaller than 15 MB.');

  const picture = await createImageBitmap(file).catch(() => {
    throw new Error('This picture could not be read. Choose another one.');
  });
  const canvas = document.createElement('canvas');
  const pen = canvas.getContext('2d');
  if (!pen) throw new Error('This browser cannot prepare pictures.');

  try {
    for (const width of WIDTHS) {
      canvas.width = Math.min(width, picture.width);
      canvas.height = Math.round((picture.height * canvas.width) / picture.width);
      // JPEG has no transparency, so clear parts would otherwise turn black.
      pen.fillStyle = '#ffffff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(picture, 0, 0, canvas.width, canvas.height);
      for (const quality of QUALITIES) {
        const url = canvas.toDataURL('image/jpeg', quality);
        if (url.length <= LARGEST_DATA_URL) return url;
      }
    }
  } finally {
    picture.close();
  }
  throw new Error('This picture has too much detail to fit. Choose a simpler one.');
}
