/* 保存の依頼と、保存済みかどうかの問い合わせを、保存用の別の拡張機能 X Media Saver に渡す。
   ダウンロード、記録、Eagle への登録は X Media Saver が行う。この番号は、X Media Saver を読み込むフォルダの場所で決まる */
const SAVER = 'pldagddphhnhonofcegaogmhadhelfgi';
chrome.runtime.onConnect.addListener(page => {
  if (page.name !== 'save') return; const out = chrome.runtime.connect(SAVER, {name: 'save'}), tell = m => { try { page.postMessage(m); } catch {} };
  page.onMessage.addListener(m => { try { out.postMessage(m); } catch {} }); page.onDisconnect.addListener(() => out.disconnect());
  out.onMessage.addListener(tell); out.onDisconnect.addListener(() => { void chrome.runtime.lastError; tell({lost: true}); });
});
chrome.runtime.onMessage.addListener((m, from, reply) => {
  if (!m.saved) return; chrome.runtime.sendMessage(SAVER, {saved: m.saved}).then(x => reply(x || null), () => reply(null)); return true;
});
