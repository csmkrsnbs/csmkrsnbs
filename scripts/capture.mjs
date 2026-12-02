import { chromium } from 'playwright';
import { mkdir, readFile, writeFile, rename, access } from 'node:fs/promises';
const projects = [
  { name: 'KINETRA Flow Studio', slug: 'kinetra', url: 'https://kinetraflow.app/', marker: /KINETRA/i },
  { name: 'CueBuddy PRO', slug: 'cuebuddy', url: 'https://cuebuddy.sokakvitrini.com/', marker: /CueBuddy/i },
  { name: 'Sokak Vitrini', slug: 'sokak-vitrini', url: 'https://sokakvitrini.com/', marker: /Sokak Vitrini/i },
  { name: 'Şehirde Bugün', slug: 'sehirde-bugun', url: 'https://bugun.sokakvitrini.com/', marker: /Şehirde Bugün|ŞEHRİN NABZINI TUT/i },
  { name: 'Sokak Vitrini Dene', slug: 'dene', url: 'https://dene.sokakvitrini.com/', marker: /SOKAK VİTRİNİ|Kendinde dene/i },
  { name: 'VOLTAVIA', slug: 'voltavia', url: 'https://www.voltavia.eu/', marker: /VOLTAVIA|Electrical Engineering/i },
  { name: 'Yaşam Rotam', slug: 'yasam', url: 'https://yasam.sokakvitrini.com/', marker: /yaşam rota|günlük plan/i },
  { name: 'Sokak Sanatı ve Sahnesi', slug: 'sanat', url: 'https://sanat.sokakvitrini.com/', marker: /Sokak Sanatı|sanat rotası/i },
  { name: 'Sokak Keşfet', slug: 'kesfet', url: 'https://kesfet.sokakvitrini.com/', marker: /Sokak Keşfet|Lezzet.*Sanat/i },
  { name: 'Sokak Hafızası', slug: 'hafiza', url: 'https://hafiza.sokakvitrini.com/', marker: /Sokak Hafızası/i },
  { name: 'Sokak Vitrini 360', slug: '360', url: 'https://360.sokakvitrini.com/', marker: /360|sanal tur/i },
  { name: 'Sokak Chat', slug: 'chat', url: 'https://chat.sokakvitrini.com/', marker: /SokakChat|sohbet alanı/i },
  { name: 'Straßenvitrine', slug: 'strassenvitrine', url: 'https://www.strassenvitrine.de/', marker: /Straßen.?vitrine|Strassen.?vitrine/i },
  { name: 'CSKONE', slug: 'cskone', url: 'https://cskone.up.railway.app/', marker: /CSK.?ONE/i },
];
await mkdir('assets/screenshots', { recursive: true });
const browser = await chromium.launch({headless: true});
let captured = 0;
try {
  for (const p of projects) {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, deviceScaleFactor: 1, locale: 'tr-TR'});
    try {
      const response = await page.goto(p.url, {waitUntil: 'domcontentloaded', timeout: 30000});
      if (!response || !response.ok()) throw new Error('HTTP ' + (response?.status() ?? 'unavailable'));
      if (new URL(page.url()).hostname !== new URL(p.url).hostname && new URL(page.url()).hostname !== 'www.' + new URL(p.url).hostname) throw new Error('Unexpected redirect');
      await page.locator('body').waitFor({state:'visible', timeout: 8000});
      await page.waitForFunction(() => document.body.innerText.trim().length > 100, {timeout: 15000}).catch(()=>{});
      const text = await page.locator('body').innerText({timeout:15000});
      if (!p.marker.test(text) || text.trim().length < 100 || /access denied|verify you are human|checking your browser|internal server error/i.test(text.slice(0,500))) throw new Error('Public project content not verified');
      await page.evaluate(() => document.fonts.ready).catch(()=>{});
      await page.screenshot({path: 'assets/screenshots/' + p.slug + '.tmp.png', animations:'disabled', timeout: 20000});
      await rename('assets/screenshots/' + p.slug + '.tmp.png', 'assets/screenshots/' + p.slug + '.png');
      captured++;
      console.log('Captured: ' + p.name);
    } catch (e) { console.warn('Skipped: ' + p.name + ': ' + e.message); }
    finally { await page.close(); }
  }
} finally { await browser.close(); }
if (!captured) { console.error('No captures succeeded; README unchanged.'); process.exit(1); }
const gallery = [];
for (const p of projects) {
  const path = 'assets/screenshots/' + p.slug + '.png';
  try { await access(path); gallery.push('### ' + p.name + '\n\n[![Public application screenshot: ' + p.name + '](' + path + ')](' + p.url + ')'); } catch {}
}
const file = 'README.md';
const readme = await readFile(file,'utf8');
const markers = /<!-- SCREENSHOTS:START -->[\s\S]*?<!-- SCREENSHOTS:END -->/;
if (!markers.test(readme)) throw new Error('Screenshot markers missing');
await writeFile(file, readme.replace(markers, '<!-- SCREENSHOTS:START -->\n' + gallery.join('\n\n') + '\n\nScreenshots are public-interface captures; they do not certify backend functionality.\n<!-- SCREENSHOTS:END -->'));
