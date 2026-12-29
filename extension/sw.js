/* 保存の依頼と、保存済みかどうかの問い合わせを、保存用の拡張機能 Save from X and pixiv to Eagle に渡す。
   ダウンロード、記録、Eagle への登録は、そちらが行う。番号は、そちらの manifest.json の key で固定されている */
const SAVER = 'hoidebplbaamidgjpjodfficoefdcolf';
chrome.runtime.onConnect.addListener(page => {
  if (page.name !== 'save') return; const out = chrome.runtime.connect(SAVER, {name: 'save'}), tell = m => { try { page.postMessage(m); } catch {} };
  page.onMessage.addListener(m => { try { out.postMessage(m); } catch {} }); page.onDisconnect.addListener(() => out.disconnect());
  out.onMessage.addListener(tell); out.onDisconnect.addListener(() => { void chrome.runtime.lastError; tell({lost: true}); });
});
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (!m.saved) return; chrome.runtime.sendMessage(SAVER, {saved: m.saved}).then(x => reply(x || null), () => reply(null)); return true;
});
