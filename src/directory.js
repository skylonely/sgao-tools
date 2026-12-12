import { matchesTool, toolByKey } from './lib/pages.js';

const favoritesKey = 'sgao.tools.favorites';
const layoutKey = 'sgao.tools.layout';

function readFavorites() {
  try {
    const keys = JSON.parse(localStorage.getItem(favoritesKey) || '[]');
    return new Set(keys.filter(toolByKey));
  } catch { return null; }
}

export function initDirectory() {
  const $ = id => document.getElementById(id);
  const search = $('tool-search');
  const grid = document.querySelector('.directory-grid');
  const cards = [...grid.querySelectorAll('[data-card]')];
  const filters = document.querySelectorAll('[data-category]');
  const views = document.querySelectorAll('[data-view]');
  const empty = $('directory-empty');
  let category = 'all';
  let favorites = readFavorites() ?? new Set();
  let temporary = false;

  function filter() {
    const savedOnly = location.hash === '#favorites';
    const query = search.value.trim();
    let count = 0;
    for (const card of cards) {
      const key = card.dataset.card;
      const saved = favorites.has(key);
      card.querySelector('.favorite').setAttribute('aria-pressed', String(saved));
      card.hidden = (savedOnly && !saved) || !matchesTool(toolByKey(key), query, category);
      if (!card.hidden) count++;
    }
    $(savedOnly ? 'home-link' : 'favorites-link').removeAttribute('aria-current');
    $(savedOnly ? 'favorites-link' : 'home-link').setAttribute('aria-current', 'page');
    $('page-title').textContent = savedOnly ? '我的收藏' : '在线工具箱';
    $('directory-intro').hidden = savedOnly || temporary;
    $('favorites-intro').hidden = !savedOnly && !temporary;
    $('favorites-intro').textContent = temporary
      ? '浏览器限制了存储，收藏仅在本页有效'
      : `已收藏 ${favorites.size} 款工具，收藏保存在当前浏览器`;
    $('directory-status').hidden = !query;
    $('directory-status').textContent = `找到 ${count} 个工具`;
    empty.hidden = count > 0;
    if (!count) {
      const noFavorites = savedOnly && favorites.size === 0;
      empty.querySelector('h3').textContent = noFavorites ? '还没有收藏工具' : '没有找到匹配的工具';
      empty.querySelector('p').textContent = noFavorites ? '点击工具卡片右上角的星标，就能在这里快速找到它。' : '试试其他关键词，或切换工具分类。';
    }
    $('search-clear').hidden = !search.value;
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.category === category));
  }

  function setLayout(layout) {
    grid.classList.toggle('list-view', layout === 'list');
    for (const button of views) button.setAttribute('aria-pressed', String(button.dataset.view === layout));
  }
  try { if (localStorage.getItem(layoutKey) === 'list') setLayout('list'); } catch { /* Optional preference. */ }
  for (const button of views) button.addEventListener('click', () => {
    setLayout(button.dataset.view);
    try { localStorage.setItem(layoutKey, button.dataset.view); } catch { /* Keep the in-page layout. */ }
  });
  for (const card of cards) {
    const button = card.querySelector('.favorite');
    button.hidden = false;
    button.addEventListener('click', () => {
      const key = card.dataset.card;
      if (favorites.has(key)) favorites.delete(key);
      else favorites.add(key);
      try {
        localStorage.setItem(favoritesKey, JSON.stringify([...favorites]));
        temporary = false;
      } catch { temporary = true; }
      filter();
      if (card.hidden) (grid.querySelector('[data-card]:not([hidden]) .favorite') || $('directory-reset')).focus();
    });
  }
  for (const button of filters) button.addEventListener('click', () => {
    category = button.dataset.category;
    filter();
  });
  search.addEventListener('input', filter);
  search.addEventListener('keydown', event => {
    if (event.isComposing) return;
    if (event.key === 'Escape') { search.value = ''; filter(); }
    if (event.key === 'Enter' && search.value.trim()) grid.querySelector('[data-card]:not([hidden]) a')?.click();
  });
  document.addEventListener('keydown', event => {
    if (event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && event.target !== search) {
      event.preventDefault();
      search.focus();
    }
  });
  $('search-clear').addEventListener('click', () => { search.value = ''; filter(); search.focus(); });
  function reset() {
    category = 'all';
    search.value = '';
    filter();
  }
  $('directory-reset').addEventListener('click', () => {
    if (location.hash === '#favorites') history.pushState(null, '', location.pathname + location.search);
    reset();
    search.focus();
  });
  window.addEventListener('hashchange', reset);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === favoritesKey) { favorites = readFavorites() ?? favorites; filter(); }
    if (!event.key || event.key === layoutKey) setLayout(event.newValue === 'list' ? 'list' : 'grid');
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted && !temporary) favorites = readFavorites() ?? favorites;
    filter();
  });
  $('directory-controls').hidden = $('favorites-link').hidden = search.parentElement.hidden = false;
  filter();
}
