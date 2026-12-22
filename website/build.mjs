import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { build, transform } from 'esbuild';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('.', import.meta.url)));
const pages = readdirSync('.').filter(f => f.endsWith('.html'));
mkdirSync('dist', { recursive: true });
for (const file of [...pages, 'styles.css', 'robots.txt', 'img']) {
  cpSync(file, 'dist/' + file, { recursive: true });
}
const urls = pages.map(file => readFileSync(file, 'utf8').match(/rel="canonical" href="([^"]+)"/)[1]);
writeFileSync('dist/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...urls.map(url => '  <url><loc>' + url + '</loc></url>'), '</urlset>'
].join('\n'));

// Run the extension's browser modules in the same order as the content script.
const rules = ['_module', 'oils', 'sugars', 'additives', 'labels', 'vocabulary', 'allergens',
  'ingestible', 'provenance', '../categories', 'product-ratings', 'ai-ratings', '../score'];
const source = rules.map(name => readFileSync('../src/engine/db/' + name + '.js', 'utf8')).join('\n;\n');
writeFileSync('dist/engine.js', (await transform(source, { minify: true, charset: 'utf8' })).code);
await build({ absWorkingDir: process.cwd(), entryPoints: ['checker.js', 'metrics.js'], bundle: true, minify: true, outdir: 'dist' });
