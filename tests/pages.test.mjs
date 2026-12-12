import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { HOME, TOOLS, SITE_URL, pageForPath, legacyDestination, matchesTool, toolByKey } from '../src/lib/pages.js';
import { renderPage, renderSitemap, escapeHTML } from '../scripts/render.mjs';

const template = await readFile(new URL('../src/index.html', import.meta.url), 'utf8');

test('independent routes resolve safely and old hash links retain query parameters', () => {
  assert.equal(pageForPath('/'), HOME);
  assert.equal(pageForPath('/index.html'), HOME);
  assert.equal(new Set(TOOLS.map(tool => tool.path)).size, 23);
  for (const tool of TOOLS) {
    assert.equal(pageForPath(tool.path), tool);
    assert.equal(pageForPath(tool.path.slice(0, -1)), tool);
    assert.equal(pageForPath(`${tool.path}index.html`), tool);
    assert.equal(legacyDestination(`#${tool.key}`, '?from=bookmark'), `${tool.path}?from=bookmark`);
  }
  for (const path of ['/unknown/', '/json-formatter/child/', '/__proto__/', '//json-formatter/', '/json-formatter/../']) assert.equal(pageForPath(path), undefined);
  for (const hash of ['#main', '#tool-directory', '#unknown', '#__proto__', '']) assert.equal(legacyDestination(hash), null);
});

test('initial HTML contains only its own tool, with unique SEO metadata and crawlable navigation', () => {
  const titles = new Set(), descriptions = new Set();
  for (const page of [HOME, ...TOOLS]) {
    const html = renderPage(template, page);
    titles.add(html.match(/<title>(.*?)<\/title>/)[1]);
    descriptions.add(html.match(/<meta name="description" content="([^"]*)"/)[1]);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
    assert.ok(html.includes(`data-page="${page.key}"`));
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${page.path}">`));
    assert.ok(html.includes(`<meta property="og:url" content="${SITE_URL}${page.path}">`));
    assert.ok(html.includes('name="twitter:card" content="summary_large_image"'));
    assert.equal((html.match(/aria-current="page"/g) || []).length, 1);
    assert.match(html, new RegExp(`<a href="${page.path}"[^>]*aria-current="page"`));
    const symbols = new Set([...html.matchAll(/<symbol id="([^"]+)"/g)].map(match => match[1]));
    for (const [, id] of html.matchAll(/<use href="#([^"]+)"/g)) assert.ok(symbols.has(id), `missing icon ${id} in ${page.path}`);
    for (const tool of TOOLS) assert.ok(html.includes(`href="${tool.path}"`));
    const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(ids.length, new Set(ids).size, `duplicate ID in ${page.path}`);
    const views = [...html.matchAll(/<section id="view-([a-z]+)"/g)].map(match => match[1]);
    assert.deepEqual(views, page.key === 'home' ? [] : [page.key]);
    assert.equal(html.includes('<dialog id="image-compare-dialog"'), page.key === 'image');
    assert.ok(!/href="#(?:json|timestamp|url|diff|ico|image|qrcode|svg|crop|color|watermark|collage|imagepdf|pdfimages|pdforganizer|pdfwatermark|ocr|metadata|cleanup|markdown|csvjson|regex|pension)"/.test(html));
    assert.equal(html.includes('href="/color-tool.css"'), page.key === 'color');
    assert.equal(html.includes('href="/watermark-tool.css"'), page.key === 'watermark');
    assert.equal(html.includes('href="/collage-tool.css"'), page.key === 'collage');
    assert.equal(html.includes('href="/image-pdf-tool.css"'), page.key === 'imagepdf');
    assert.ok(!html.includes('src="/vendor/pdf-lib'));
    assert.equal(html.includes('href="/pdf-images-tool.css"'), page.key === 'pdfimages');
    assert.equal(html.includes('href="/pdf-organizer-tool.css"'), page.key === 'pdforganizer');
    assert.equal(html.includes('href="/pdf-watermark-tool.css"'), page.key === 'pdfwatermark');
    assert.equal(html.includes('href="/ocr-tool.css"'), page.key === 'ocr');
    assert.equal(html.includes('href="/metadata-tool.css"'), page.key === 'metadata');
    assert.equal(html.includes('href="/text-cleanup-tool.css"'), page.key === 'cleanup');
    assert.equal(html.includes('href="/markdown-tool.css"'), page.key === 'markdown');
    assert.equal(html.includes('href="/csv-json-tool.css"'), page.key === 'csvjson');
    assert.equal(html.includes('href="/regex-tool.css"'), page.key === 'regex');
    assert.equal(html.includes('href="/pension-tool.css"'), page.key === 'pension');
    assert.ok(!html.includes('src="/vendor/pdfjs'));
    if (page.key !== 'home') {
      assert.ok(html.includes('如何使用'));
      assert.ok(html.includes('常见问题'));
      assert.ok(html.includes(escapeHTML(page.faqs[0][1])));
    } else assert.equal((html.match(/data-card="/g) || []).length, 23);
  }
  assert.equal(titles.size, 24);
  assert.equal(descriptions.size, 24);
});

test('structured data and sitemap agree on canonical pages without invented ratings or dates', () => {
  for (const page of [HOME, ...TOOLS]) {
    const html = renderPage(template, page);
    const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(data['@context'], 'https://schema.org');
    const webpage = data['@graph'].find(item => item['@type'] === (page.key === 'home' ? 'CollectionPage' : 'WebPage'));
    assert.equal(webpage.url, `${SITE_URL}${page.path}`);
    if (page.key !== 'home') {
      const crumbs = data['@graph'].find(item => item['@type'] === 'BreadcrumbList').itemListElement;
      assert.deepEqual(crumbs.map(crumb => crumb.item), [`${SITE_URL}/`, `${SITE_URL}${page.path}`]);
    } else assert.equal(data['@graph'].find(item => item['@type'] === 'ItemList').itemListElement.length, 23);
    assert.equal(JSON.stringify(data).includes('aggregateRating'), false);
  }
  const sitemap = renderSitemap();
  assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(match => match[1]), [HOME, ...TOOLS].map(page => `${SITE_URL}${page.path}`));
  assert.ok(!sitemap.includes('#'));
  assert.ok(!sitemap.includes('<lastmod>'));
});

test('directory combines category and normalized search, including format and Chinese aliases', () => {
  const find = (query, category = 'all') => TOOLS.filter(tool => matchesTool(tool, query, category)).map(tool => tool.key);
  assert.equal(find('').length, 23);
  assert.deepEqual(find('', 'image'), ['ico', 'image', 'svg', 'crop', 'color', 'watermark', 'collage', 'metadata']);
  assert.deepEqual(find('  ＪＳＯＮ  '), ['json','csvjson']);
  assert.deepEqual(find('PNG', 'image'), ['ico', 'image', 'svg', 'crop', 'color', 'watermark', 'collage', 'metadata']);
  assert.deepEqual(find('拼图'), ['collage']);
  assert.deepEqual(find('PDF', 'document'), ['imagepdf', 'pdfimages', 'pdforganizer', 'pdfwatermark']);
  assert.deepEqual(find('扫描件'), ['imagepdf', 'pdfimages', 'ocr']);
  assert.deepEqual(find('取色'), ['color']);
  assert.deepEqual(find('EXIF'), ['metadata']);
  assert.deepEqual(find('GPS'), ['metadata']);
  assert.deepEqual(find('替换'), ['cleanup','regex']);
  assert.deepEqual(find('Markdown'), ['markdown','csvjson']);
  assert.deepEqual(find('CSV'), ['csvjson']);
  assert.deepEqual(find('README'), ['markdown']);
  assert.equal(find('', 'dev').length, 8);
  assert.deepEqual(find('正则'), ['regex']);
  assert.deepEqual(find('REGEXP'), ['regex']);
  assert.deepEqual(find('退休工资', 'life'), ['pension']);
  assert.deepEqual(find('水印'), ['watermark', 'pdfwatermark']);
  assert.deepEqual(find('图片 压缩'), ['image']);
  assert.deepEqual(find('WiFi', 'dev'), []);
  assert.deepEqual(find('不存在的工具'), []);
  assert.ok(matchesTool(toolByKey('qrcode'), 'WiFi'));
  assert.ok(matchesTool(toolByKey('ico'), 'favicon'));
});

test('unknown paths get an authored noindex 404 and output escaping preserves literal text', async () => {
  const notFound = await readFile(new URL('../public/404.html', import.meta.url), 'utf8');
  assert.ok(notFound.includes('<meta name="robots" content="noindex">'));
  assert.ok(notFound.includes('href="/"'));
  assert.equal(escapeHTML('<img src="x" onerror=\'bad\'> &'), '&lt;img src=&quot;x&quot; onerror=&#39;bad&#39;&gt; &amp;');
});
