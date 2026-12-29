/* 変えるとすぐに保存され、開いている一覧にも反映される */
document.documentElement.lang = chrome.i18n.getUILanguage(); document.title = chrome.i18n.getMessage('name');
for (const e of document.querySelectorAll('[data-msg]')) e.textContent = chrome.i18n.getMessage(e.dataset.msg);
for (const e of document.querySelectorAll('[data-label]')) e.setAttribute('aria-label', chrome.i18n.getMessage(e.dataset.label));
chrome.storage.local.get('settings').then(({settings}) => {
  const S = {...XT_SETTINGS, ...settings};
  for (const e of document.querySelectorAll('input')) {
    if (e.type === 'radio') e.checked = S[e.name] === e.value; else if (e.type === 'checkbox') e.checked = S[e.name]; else e.value = S[e.name];
    e.addEventListener(e.type === 'range' ? 'input' : 'change', () => { S[e.name] = e.type === 'checkbox' ? e.checked : e.type === 'range' ? +e.value : e.value; chrome.storage.local.set({settings: S}); });
  }
});
