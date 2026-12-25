// Android launcher icons from art/logo.png: node art/ikonlar.mjs
import sharp from 'sharp';

const BG = { r: 18, g: 28, b: 37 };
const res = 'android/app/src/main/res';
const mark = await sharp('art/logo.png').extract({ left: 540, top: 455, width: 755, height: 800 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width, height } = mark.info;

// Cut the mark out of its dark tile: how far a pixel is from the tile's colour becomes its opacity.
const cut = (white) => {
  const out = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const [r, g, b] = mark.data.subarray(i * 3, i * 3 + 3);
    const far = Math.min(1, (Math.abs(r - BG.r) + Math.abs(g - BG.g) + Math.abs(b - BG.b)) / 200);
    out.set(white ? [255, 255, 255] : [r, g, b], i * 4);
    out[i * 4 + 3] = Math.round(far * 255);
  }
  return sharp(out, { raw: { width, height, channels: 4 } }).png().toBuffer();
};
const colour = await cut(false);
const white = await cut(true);

async function icon(art, size, share, background, round, file) {
  const inner = Math.round(size * share);
  const input = await sharp(art).resize({ height: inner }).toBuffer();
  let img = sharp({ create: { width: size, height: size, channels: 4, background: background ? { ...BG, alpha: 1 } : { r: 0, g: 0, b: 0, alpha: 0 } } }).composite([{ input }]);
  if (round) {
    const r = round * size;
    const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${r}"/></svg>`);
    img = sharp(await img.png().toBuffer()).composite([{ input: mask, blend: 'dest-in' }]);
  }
  await img.png().toFile(file);
}

for (const [name, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  const dir = `${res}/mipmap-${name}`;
  await icon(colour, 48 * scale, 0.68, true, 0.22, `${dir}/ic_launcher.png`);
  await icon(colour, 48 * scale, 0.62, true, 0.5, `${dir}/ic_launcher_round.png`);
  await icon(colour, 108 * scale, 0.46, false, 0, `${dir}/ic_launcher_foreground.png`);
  await icon(white, 108 * scale, 0.46, false, 0, `${dir}/ic_launcher_monochrome.png`);
}
