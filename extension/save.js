/* Save from X and pixiv to Eagle への保存の依頼。渡す形は、Save from X and pixiv to Eagle が受け取る形に合わせる */
const XTSave = (() => {
  const {msg} = XT_I18N, /* 保存用の拡張機能が返すエラーのキー */ CODES = ['interrupted', 'noImage', 'emptyFile'], saved = new Map(), asked = new Set(), subs = new Set(), key = (p, m) => p.id + '_' + m.n, who = p => p.user.screen.toLowerCase(), alive = () => !!globalThis.chrome?.runtime?.id;
  const has = (p, m) => !!saved.get(who(p))?.has(key(p, m));
  /* 投稿者ごとの保存済みの一覧を聞く。again は、詳細の画面で保存した分を反映するため */
  async function ask(P, again) {
    const W = [...new Set(P.map(who))].filter(w => again || !asked.has(w)); if (!W.length || !alive()) return; W.forEach(w => asked.add(w));
    const r = await chrome.runtime.sendMessage({saved: W}).catch(() => null); if (!r) return W.forEach(w => asked.delete(w)); for (const w of W) saved.set(w, new Set(r[w] || [])); subs.forEach(f => f());
  }
  /* 保存用の拡張機能があるか。なければ、一覧に保存ボタンを出さない */
  const ready = async () => alive() && !!await chrome.runtime.sendMessage({saved: []}).catch(() => null);
  const row = p => ({post_id: p.id, text: p.text, urls: p.urls, created_at: new Date(p.at).toISOString(), conversation_id: p.talk || null, in_reply_to_user_id: p.replyUser || null, in_reply_to_post_id: p.replyTo || null, like_count: p.like, retweet_count: p.rt, reply_count: p.reply, quote_count: p.quote, bookmark_count: p.bm, impression_count: p.view, metrics_updated_at: p.heard, media_count: p.count, partial: false,
    author: {author_id: p.user.id, username: p.user.screen, name: p.user.name, description: p.user.bio, location: p.user.location, followers_count: p.user.followers, profile_image_url: p.user.avatar || null, urls: p.user.links},
    media: p.media.map(m => ({media_key: m.key || null, position: m.n, type: m.type, url: m.url, width: m.w, height: m.h, duration_ms: m.ms}))});
  /* 1件の投稿の、M の画像を保存する。end には、保存した枚数と、失敗したときの理由を渡す */
  function save(p, M, end) {
    const items = M.filter(m => !has(p, m)).map(m => ({id: key(p, m), post: p.id, n: m.n, url: m.url, name: `twitter_${p.id}_${String(m.n).padStart(2, '0')}.${m.ext}`})); let ok = 0, why = '', over = false;
    const fin = () => { if (!over) { over = true; end(ok, why || (ok < items.length ? msg('interrupted') : '')); } }; if (!alive()) { why = msg('reload'); return fin(); }
    const port = chrome.runtime.connect({name: 'save'}); port.onDisconnect.addListener(fin);
    port.onMessage.addListener(x => { if (x.ok) { ok++; if (!saved.has(who(p))) saved.set(who(p), new Set()); saved.get(who(p)).add(x.ok); } if (x.why) why = CODES.includes(x.why) ? msg(x.why) : x.why; if (x.lost && !over) why ||= msg('noSaver'); if (x.end || x.lost) { fin(); port.disconnect(); } });
    port.postMessage({who: p.user.screen, dir: p.user.screen, items, record: {version: 1, source: 'twitter', method: M.length < p.media.length ? 'selected' : 'single', username: p.user.screen, saved_at: new Date().toISOString(), posts: [row(p)]}, from: {via: 'viewer'}});
  }
  return {has, ask, ready, save, subs, alive};
})();
