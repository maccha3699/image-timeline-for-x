/* X のページが自分で受け取った、ホームのタイムラインとリストのデータの写しを viewer.js に渡す。X への通信は増やさない。
   自作の別の拡張機能(Save from X and pixiv to Eagle)から写し、タイムラインだけに絞った。イベントの名前は、Save from X and pixiv to Eagle と分ける */
(() => {
  const HAS = /home_timeline_urt|"tweets_timeline"/, api = u => /\/graphql\/[^?]*Timeline/.test(u) && !/\/User[^/]*(\?|$)/.test(u);
  const tell = d => document.dispatchEvent(new CustomEvent('xtv:data', {detail: JSON.stringify(d)}));
  /* どのタイムラインかを、通信の名前とリストの番号で見分ける */
  const name = (url, sent) => { const op = url.split('?')[0].split('/').pop(); let list = ''; try { list = JSON.parse(new URL(url, location.href).searchParams.get('variables') || 'null')?.listId || JSON.parse(sent)?.variables?.listId || ''; } catch {} return op + ':' + list; };
  /* 失敗した応答も渡す。Xの制限に達したことを知るため */
  const pass = (url, sent, status, head, body) => { if (status === 200 && !HAS.test(body)) return; const n = k => { const v = head(k); return v == null ? null : +v; }; tell({key: name(url, sent), status, left: n('x-rate-limit-remaining'), reset: n('x-rate-limit-reset'), body: status === 200 ? body : ''}); };
  /* 新しい画面は fetch、以前の画面は XMLHttpRequest で受け取る */
  /* いいね、リポスト、ブックマークの結果を渡す。一覧から押した結果を確かめ、詳細の画面で押した分も一覧に反映するため */
  const DID = {FavoriteTweet: ['like', true], UnfavoriteTweet: ['like', false], likeButtonControlUnfavoriteMutation: ['like', false], CreateRetweet: ['rt', true], DeleteRetweet: ['rt', false], retweetButtonUnretweetMutation: ['rt', false], BookmarkAdd: ['bm', true], CreateBookmark: ['bm', true], BookmarkDelete: ['bm', false], DeleteBookmark: ['bm', false]};
  const done = ([k, on], id, ok) => document.dispatchEvent(new CustomEvent('xtv:did', {detail: JSON.stringify({k, on, id, ok})}));
  let spare = {left: NaN, reset: NaN};
  const F = window.fetch;
  window.fetch = function (a, b) {
    const url = String(a?.url ?? a), p = F.apply(this, arguments);
    if (/\/TweetResultByRestId(\?|$)/.test(url)) p.then(r => { const n = k => +(r.headers.get(k) ?? NaN); spare = {left: n('x-rate-limit-remaining'), reset: n('x-rate-limit-reset')}; }, () => {});
    const did = DID[url.split('?')[0].split('/').pop()], id = did && String(b?.body ?? '').match(/\d{15,20}/)?.[0];
    if (id) p.then(r => r.clone().text().then(t => done(did, id, r.ok && !/"errors":\s*\[\s*\{/.test(t))), () => done(did, id, false)).catch(() => {});
    if (api(url)) p.then(r => r.clone().text().then(t => pass(url, b?.body, r.status, k => r.headers.get(k), t)), () => pass(url, b?.body, 0, () => null, '')).catch(() => {});
    return p;
  };
  const O = XMLHttpRequest.prototype.open, S = XMLHttpRequest.prototype.send, sent = new WeakMap();
  XMLHttpRequest.prototype.send = function (b) { sent.set(this, b); return S.apply(this, arguments); };
  XMLHttpRequest.prototype.open = function (m, u) { const url = String(u), did = DID[url.split('?')[0].split('/').pop()]; if (did) this.addEventListener('loadend', () => { const id = String(sent.get(this) ?? '').match(/\d{15,20}/)?.[0]; if (id) done(did, id, this.status === 200); }); if (api(url)) this.addEventListener('loadend', () => { try { pass(url, sent.get(this), this.status, k => this.getResponseHeader(k), typeof this.response === 'string' ? this.response : JSON.stringify(this.response)); } catch {} }); return O.apply(this, arguments); };
  /* 投稿の詳細へ移る。ページを読み直さない */
  document.addEventListener('xtv:go', e => { history.pushState({}, '', e.detail); dispatchEvent(new PopStateEvent('popstate', {state: {}})); });
  /* 押される前に、投稿かプロフィールを X に読み込ませる。X のリンクにマウスを乗せたときと同じ処理(TanStack Router の preloadRoute)を呼ぶ。
     2026年12月29日に測ると、押してから詳細が出るまでが約450ミリ秒から約60ミリ秒になった。見つからない画面では何もしない */
  let router = null, looked = 0; const early = new Map();
  function find() {
    if (router || Date.now() - looked < 3000) return router; looked = Date.now(); const e = document.querySelector('main'), k = e && Object.keys(e).find(k => k.startsWith('__reactFiber'));
    for (let f = k && e[k], i = 0; f && i < 1000; f = f.return, i++) for (const v of [f.memoizedProps?.value, f.memoizedProps?.router]) if (typeof v?.preloadRoute === 'function') return router = v; return null;
  }
  document.addEventListener('xtv:near', e => {
    const to = e.detail, now = Date.now(); if (now - (early.get(to) || 0) < 30000 || spare.left < 50 && spare.reset * 1000 > now) return;
    try { const R = find(); if (!R) return; early.set(to, now); Promise.resolve(R.preloadRoute({to})).catch(() => {}); } catch {}
  });
  /* 新しい画面では、最初の1回分がページのスクリプトに文字列で埋め込まれ、実行されると消える。消える前に写す */
  const seen = t => { for (const [, s] of t.matchAll(/"((?:[^"\\]|\\.)*)"/g)) if (HAS.test(s)) try { const b = JSON.parse(`"${s}"`); tell({key: '', status: 200, left: null, reset: null, body: b.slice(b.indexOf('{'))}); } catch {} };
  const eye = new MutationObserver(L => L.forEach(m => m.addedNodes.forEach(n => { if (n.nodeName === 'SCRIPT' && !n.src && HAS.test(n.textContent)) seen(n.textContent); })));
  eye.observe(document, {childList: true, subtree: true}); addEventListener('load', () => setTimeout(() => eye.disconnect(), 5000));
})();
