/** Shrinks a photo in the browser. Nothing is uploaded here. */
export async function shrink(file: Blob, max = 1024) {
  const bmp = await createImageBitmap(file).catch(() => { throw new Error('That file isn’t a photo this device can open. Try a JPG or PNG.'); });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height)), c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k); c.getContext('2d')!.drawImage(bmp, 0, 0, c.width, c.height); bmp.close();
  return { canvas: c, base64: c.toDataURL('image/jpeg', 0.82).split(',')[1], mime: 'image/jpeg' };
}
