import { SITE_URL, HOME, TOOLS, HOME_ORDER, CATEGORIES, toolByKey } from '../src/lib/pages.js';

export const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const link = tool => `<a href="${tool.path}">${icon(tool.icon)}<span>${escapeHTML(tool.name)}</span></a>`;

function structuredData(page) {
  const website = { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, name: 'SGAO 工具箱', url: `${SITE_URL}/`, inLanguage: 'zh-CN' };
  const webpage = { '@type': page.key === 'home' ? 'CollectionPage' : 'WebPage', '@id': `${SITE_URL}${page.path}#webpage`, url: `${SITE_URL}${page.path}`, name: page.title, description: page.description, inLanguage: 'zh-CN', isPartOf: { '@id': website['@id'] } };
  const graph = [website, webpage];
  if (page.key === 'home') {
    graph.push({ '@type': 'ItemList', name: '在线工具导航', itemListElement: HOME_ORDER.map((key, i) => { const tool = toolByKey(key); return { '@type': 'ListItem', position: i + 1, name: tool.name, url: `${SITE_URL}${tool.path}` }; }) });
  } else {
    webpage.breadcrumb = { '@id': `${SITE_URL}${page.path}#breadcrumb` };
    graph.push({ '@type': 'BreadcrumbList', '@id': webpage.breadcrumb['@id'], itemListElement: [{ '@type': 'ListItem', position: 1, name: '工具导航', item: `${SITE_URL}/` }, { '@type': 'ListItem', position: 2, name: page.name, item: `${SITE_URL}${page.path}` }] });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replaceAll('<', '\\u003c');
}

function metadata(page) {
  const title = escapeHTML(page.title), description = escapeHTML(page.description), url = `${SITE_URL}${page.path}`;
  return `<title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${url}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="zh_CN">
  <meta property="og:site_name" content="SGAO 工具箱">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${SITE_URL}/social-cover.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="SGAO 工具箱 · 日常开发，顺手一点">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${title}">
  <meta name="twitter:description" content="${description}">
  <meta name="twitter:image" content="${SITE_URL}/social-cover.png">
  <meta name="twitter:image:alt" content="SGAO 工具箱 · 日常开发，顺手一点">
  <script type="application/ld+json">${structuredData(page)}</script>`;
}

const categoryIcons = { all: 'grid', image: 'image', document: 'file', dev: 'code', share: 'link', life: 'calculator' };
const toolIcon = tool => `<span class="tool-icon tone-${tool.category}" data-icon="${tool.key}">${icon(tool.icon)}</span>`;

function navigation(page) {
  const home = page.key === 'home';
  const groups = home ? '' : CATEGORIES.slice(1).map(({ key, name }) => `
    <div><strong>${name}</strong>
    ${TOOLS.filter(tool => tool.category === key).map(tool => `<a href="${tool.path}"${page.key === tool.key ? ' aria-current="page"' : ''}>${icon(tool.icon)}${escapeHTML(tool.name)}</a>`).join('')}
    </div>`).join('');
  return `<nav class="site-nav" aria-label="工具导航">
    <a href="/" id="home-link"${home ? ' aria-current="page"' : ''}>工具导航</a>
    ${home ? '' : `<details class="tool-switcher"><summary>${icon('grid')}切换工具</summary><div class="tool-menu">${groups}</div></details>`}
    <a href="/#favorites" id="favorites-link"${home ? ' hidden' : ''}>${icon('star')}我的收藏</a>
  </nav>`;
}

function homeContent() {
  const cards = HOME_ORDER.map(key => {
    const tool = toolByKey(key);
    return `<article class="directory-card" data-card="${key}">
      <a href="${tool.path}">${toolIcon(tool)}<h3>${escapeHTML(tool.name)}</h3><p>${escapeHTML(tool.card)}</p></a>
      <button type="button" class="favorite" aria-label="收藏${escapeHTML(tool.name)}" aria-pressed="false" hidden>${icon('star')}</button>
    </article>`;
  }).join('\n');
  const filters = CATEGORIES.map(({ key, name }) => `<button type="button" data-category="${key}" class="directory-filter" aria-pressed="${key === 'all'}">${icon(categoryIcons[key])}${name}</button>`).join('');
  return `<section class="home-hero" aria-labelledby="page-title">
      <h1 id="page-title">在线工具箱</h1>
      <p id="directory-intro"><span>${TOOLS.length} 款免费工具</span> · <span>无需登录</span><span>浏览器本地处理</span></p>
      <p id="favorites-intro" hidden></p>
      <div class="directory-search" role="search" hidden>
        ${icon('search')}<label class="sr-only" for="tool-search">搜索工具</label>
        <input type="search" id="tool-search" placeholder="搜索工具，如压缩、PDF、JSON" autocomplete="off" maxlength="100" aria-keyshortcuts="/">
        <kbd aria-hidden="true">/</kbd><button type="button" id="search-clear" aria-label="清空搜索" hidden>×</button>
      </div>
    </section>
    <section id="tool-directory" class="tool-directory" aria-labelledby="directory-title">
      <h2 class="sr-only" id="directory-title">工具导航</h2>
      <div class="directory-controls" id="directory-controls" hidden>
        <div class="directory-filters" role="group" aria-label="工具分类">${filters}</div>
        <div class="view-switch" role="group" aria-label="显示方式">
          <button type="button" data-view="grid" aria-label="网格视图" title="网格视图" aria-pressed="true">${icon('grid')}</button>
          <button type="button" data-view="list" aria-label="列表视图" title="列表视图" aria-pressed="false">${icon('list')}</button>
        </div>
      </div>
      <p class="directory-results" id="directory-status" role="status" hidden></p>
      <div class="directory-grid">${cards}</div>
      <div class="directory-empty" id="directory-empty" hidden>${icon('search')}<h3></h3><p></p>
        <button class="button secondary" id="directory-reset" type="button">显示全部工具</button>
      </div>
    </section>`;
}

function guideContent(tool) {
  return `<section class="tool-guide" aria-labelledby="guide-title"><div class="guide-intro"><h2 id="guide-title">使用指南</h2><p>${escapeHTML(tool.intro)}</p></div><div class="guide-columns"><div class="guide-steps"><h3>如何使用</h3><ol>${tool.steps.map(step => `<li>${escapeHTML(step)}</li>`).join('')}</ol></div><div class="guide-faq"><h3>常见问题</h3>${tool.faqs.map(([question, answer]) => `<details><summary>${escapeHTML(question)}</summary><p>${escapeHTML(answer)}</p></details>`).join('')}</div></div><div class="related-heading"><h3>相关工具</h3><a href="/">查看全部工具</a></div><div class="related-tools">${tool.related.map(key => link(toolByKey(key))).join('')}</div></section>`;
}

export function renderPage(template, page = HOME) {
  const sections = [...template.matchAll(/        <section id="view-([a-z]+)"[\s\S]*?<\/section>/g)];
  if (sections.length !== TOOLS.length) throw new Error('工具模板数量不匹配');
  let content;
  if (page.key === 'home') content = homeContent();
  else {
    const section = sections.find(match => match[1] === page.key);
    if (!section) throw new Error(`工具模板缺失: ${page.key}`);
    content = `<div class="page-heading">
      ${toolIcon(page)}<div><h1 id="page-title">${escapeHTML(page.name)}</h1><p id="page-description">${escapeHTML(page.card)}</p></div>
      <span class="local-badge">${icon('shield')}浏览器本地处理</span>
    </div>\n${section[0].replace(' hidden>', '>')}\n${guideContent(page)}`;
  }
  let html = template
    .replace(/<title>[\s\S]*?<meta name="description"[^>]*>/, () => metadata(page))
    .replace('<body>', `<body data-page="${page.key}">`)
    .replace('<!-- navigation -->', () => navigation(page))
    .replace(/        <!-- page content -->[\s\S]*?(?=        <footer class="page-footer">)/, () => `${content}\n`)
    .replace('<link rel="stylesheet" href="/styles.css">', '<link rel="stylesheet" href="/styles.css">\n  <link rel="stylesheet" href="/portal.css">');
  const stylesheet = { image: 'image-tool', qrcode: 'qr-tool', svg: 'svg-tool', ico: 'favicon-tool', crop: 'crop-tool', color: 'color-tool', watermark: 'watermark-tool', collage: 'collage-tool', imagepdf: 'image-pdf-tool', pdfimages: 'pdf-images-tool', pdforganizer: 'pdf-organizer-tool', pdfwatermark: 'pdf-watermark-tool', ocr: 'ocr-tool', metadata: 'metadata-tool', cleanup: 'text-cleanup-tool', markdown: 'markdown-tool', csvjson: 'csv-json-tool', regex: 'regex-tool', pension: 'pension-tool' }[page.key];
  html = html.replace(/  <link rel="stylesheet" href="\/(image-tool|qr-tool|svg-tool|favicon-tool|crop-tool|color-tool|watermark-tool|collage-tool|image-pdf-tool|pdf-images-tool|pdf-organizer-tool|pdf-watermark-tool|ocr-tool|metadata-tool|text-cleanup-tool|markdown-tool|csv-json-tool|regex-tool|pension-tool)\.css">\n/g, (match, name) => name === stylesheet ? match : '');
  if (page.key !== 'image') html = html.replace(/  <dialog id="image-compare-dialog"[\s\S]*?<\/dialog>\n/, '');
  return html;
}

export function renderSitemap() {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[HOME, ...TOOLS].map(page => `  <url><loc>${SITE_URL}${page.path}</loc></url>`).join('\n')}\n</urlset>\n`;
}
