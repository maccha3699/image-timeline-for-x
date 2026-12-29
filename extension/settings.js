/* 変更は即時に保存し、表示中の一覧にも反映する */
const words = () => { document.documentElement.lang = XT_I18N.tag(); document.title = XT_I18N.msg('name'); for (const e of document.querySelectorAll('[data-msg]')) e.textContent = XT_I18N.msg(e.dataset.msg); for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', XT_I18N.msg(e.dataset.label)); };
chrome.storage.local.get('settings').then(({settings}) => {
  const S = {...XT_SETTINGS, ...settings}; XT_I18N.set(S.lang); words();
  for (const e of document.querySelectorAll('input,select')) {
    if (e.type === 'radio') e.checked = S[e.name] === e.value; else if (e.type === 'checkbox') e.checked = S[e.name]; else e.value = S[e.name];
    e.addEventListener(e.type === 'range' ? 'input' : 'change', () => { S[e.name] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; chrome.storage.local.set({settings: S}); if (e.name === 'lang') { XT_I18N.set(S.lang); words(); } });
  }
});
