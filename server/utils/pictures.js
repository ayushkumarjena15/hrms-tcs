const SIGNATURES = { png: '89504e47', jpeg: 'ffd8ff', webp: '52494646' };

/** True for a PDF file sent as text. */
export function isPdf(value, maxLength) {
  return typeof value === 'string' && value.length <= maxLength && /^data:application\/pdf;base64,JVBERi[A-Za-z0-9+/]+={0,2}$/.test(value);
}

/** True for a real PNG, JPEG or WebP picture. SVG is refused because it can hold scripts. */
export function isPicture(value, maxLength) {
  if (typeof value !== 'string' || value.length > maxLength) return false;
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  return Boolean(match) && Buffer.from(match[2].slice(0, 16), 'base64').toString('hex').startsWith(SIGNATURES[match[1]]);
}
