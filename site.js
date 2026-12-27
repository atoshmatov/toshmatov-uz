// Shared behaviour for toshmatov.uz: theme toggle on every page, language switching on app pages.
(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'site-theme';
  var LANG_KEY = 'portfolio-language';
  var LANGS = ['en', 'uz', 'ru'];
  var darkQuery = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;

  var themeLabels = {
    en: { toDark: 'Switch to dark theme', toLight: 'Switch to light theme' },
    uz: { toDark: 'Qorongʻi mavzuga oʻtish', toLight: 'Yorugʻ mavzuga oʻtish' },
    ru: { toDark: 'Включить тёмную тему', toLight: 'Включить светлую тему' }
  };

  function store(key, value) {
    try { localStorage.setItem(key, value); } catch (error) { /* Storage may be blocked. */ }
  }
  function read(key) {
    try { return localStorage.getItem(key); } catch (error) { return null; }
  }

  // The language the reader currently sees. Privacy pages switch visible sections, not <html lang>.
  function pageLanguage() {
    var visible = document.querySelector('section.lang:not([hidden])');
    var lang = (visible && visible.getAttribute('lang')) || root.lang || 'en';
    lang = lang.slice(0, 2);
    return LANGS.indexOf(lang) > -1 ? lang : 'en';
  }

  function currentTheme() {
    var set = root.getAttribute('data-theme');
    if (set === 'light' || set === 'dark') return set;
    return darkQuery && darkQuery.matches ? 'dark' : 'light';
  }

  function syncThemeUi() {
    var theme = currentTheme();
    var labels = themeLabels[pageLanguage()];
    var label = theme === 'dark' ? labels.toLight : labels.toDark;
    document.querySelectorAll('.theme-toggle').forEach(function (button) {
      button.setAttribute('aria-label', label);
      button.setAttribute('title', label);
    });
    var bg = getComputedStyle(root).getPropertyValue('--bg').trim();
    if (bg && root.hasAttribute('data-theme')) {
      document.querySelectorAll('meta[name="theme-color"]').forEach(function (meta) { meta.setAttribute('content', bg); });
    }
  }

  document.querySelectorAll('.theme-toggle').forEach(function (button) {
    button.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      store(THEME_KEY, next);
      syncThemeUi();
    });
  });
  if (darkQuery && darkQuery.addEventListener) darkQuery.addEventListener('change', syncThemeUi);

  // Keep labels and links in step with the page language.
  var privacyBack = document.querySelector('.policy-main') ? document.querySelector('.site-header .back') : null;
  function onLanguageShown() {
    syncThemeUi();
    if (privacyBack) {
      var base = privacyBack.getAttribute('href').split('#')[0];
      privacyBack.setAttribute('href', base + '#' + pageLanguage());
    }
  }
  if (window.MutationObserver) {
    new MutationObserver(onLanguageShown).observe(root, { attributes: true, subtree: true, attributeFilter: ['lang', 'hidden'] });
  }
  onLanguageShown();

  // App pages: text for each language lives in <script type="application/json" id="i18n">.
  var source = document.getElementById('i18n');
  if (!source) return;
  var strings;
  try { strings = JSON.parse(source.textContent); } catch (error) { return; }

  function pickLanguage() {
    var fromHash = location.hash.slice(1);
    if (LANGS.indexOf(fromHash) > -1) return fromHash;
    var saved = read(LANG_KEY);
    if (LANGS.indexOf(saved) > -1) return saved;
    var browser = (navigator.language || '').slice(0, 2);
    return LANGS.indexOf(browser) > -1 ? browser : 'en';
  }

  function applyLanguage(lang) {
    var t = strings[lang] || strings.en;
    root.lang = lang;
    if (t.title) document.title = t.title;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var value = t[el.getAttribute('data-i18n')];
      if (typeof value === 'string') el.textContent = value;
    });
    var privacy = document.querySelector('a[data-i18n="privacy"]');
    if (privacy) privacy.setAttribute('href', privacy.getAttribute('href').split('#')[0] + '#' + lang);
    document.querySelectorAll('.language-button').forEach(function (button) {
      var active = button.getAttribute('data-language') === lang;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    var switcher = document.querySelector('.language-switcher');
    if (switcher && t.languageLabel) switcher.setAttribute('aria-label', t.languageLabel);
  }

  document.querySelectorAll('.language-button').forEach(function (button) {
    button.addEventListener('click', function () {
      var lang = button.getAttribute('data-language');
      applyLanguage(lang);
      store(LANG_KEY, lang);
      if (history.replaceState) history.replaceState(null, '', '#' + lang);
    });
  });

  applyLanguage(pickLanguage());
})();
