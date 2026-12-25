// Language choice. Loaded before every other script.
// LL(zh, en) returns the text of the current language; every display string in the game goes through it.
// The language is fixed for the life of the page: changing it saves the choice and reloads.
(function () {
  const KEY = 'starfirefly_lang';
  let lang = null;
  try { const q = new URLSearchParams(location.search).get('lang'); if (q === 'en' || q === 'zh') { lang = q; localStorage.setItem(KEY, q); } } catch (e) {}
  if (!lang) { try { const s = localStorage.getItem(KEY); if (s === 'en' || s === 'zh') lang = s; } catch (e) {} }
  // No choice yet: follow the browser. A scripted browser (the tests, the trailer recorder) gets Chinese, the language the scripts are written against.
  if (!lang) lang = navigator.webdriver || /^zh\b/i.test(navigator.language || '') ? 'zh' : 'en';
  window.SF_LANG = lang;
  window.LL = lang === 'en' ? (zh, en) => (en === undefined ? zh : en) : (zh) => zh;
  window.SF_setLang = (l) => {
    if (l !== 'en' && l !== 'zh') return;
    try { localStorage.setItem(KEY, l); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete('lang'); location.replace(u.toString());
  };
  document.documentElement.lang = lang === 'en' ? 'en' : 'zh-CN';
  if (lang === 'en') document.documentElement.classList.add('lang-en');
})();
