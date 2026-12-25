// Turns the source art into the files the app loads: node art/hazirla.mjs <folder with the product renders>
import fs from 'node:fs';
import sharp from 'sharp';

const [renders] = process.argv.slice(2);

await sharp('art/logo.png').extract({ left: 183, top: 273, width: 1500, height: 1500 }).resize(600).png({ palette: true }).toFile('public/logo.png');
const mark = await sharp('art/logo.png').extract({ left: 437, top: 375, width: 960, height: 960 }).png().toBuffer();
await sharp(mark).resize(192).png({ palette: true }).toFile('public/mark.png');
await sharp(mark).resize(512).png({ palette: true }).toFile('public/app-icon.png');

// The onboarding pictures keep the sky behind them; the page continues the gradient above.
for (const [name, left] of [['s1', 14], ['s2', 19], ['s3', 24]]) {
  const file = `art/kaynak/${name}.jpg`;
  if (!fs.existsSync(file)) continue;
  const cut = await sharp(file).extract({ left, top: 66, width: 933, height: 804 }).toBuffer();
  await sharp(cut).webp({ quality: 88 }).toFile(`public/tanitim-${name.slice(1)}.webp`);
  const { data } = await sharp(cut).extract({ left: 20, top: 6, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
  console.log(name, 'top colour', [...data].join(','));
}

if (renders) {
  for (const f of fs.readdirSync(renders).filter((f) => f.endsWith('.png'))) {
    await sharp(`${renders}/${f}`).resize(640).webp({ quality: 80 }).toFile(`public/urun/${f.replace('.png', '.webp')}`);
  }
}
