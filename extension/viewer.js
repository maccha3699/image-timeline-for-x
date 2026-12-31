/* ホームのタイムラインの上に、画像と動画の一覧を重ねる。押すと、X の投稿の詳細へ移る。戻ると、同じ位置から続けて見られる。
   並べ方や出すものは、拡張機能の設定(settings.html)で変える。
   x.com は innerHTML を禁じているので、要素は el() で作る */
(() => {
  const NS = 'http://www.w3.org/2000/svg', HOME = /^\/home\/?$/, main = () => document.querySelector('main');
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter(k => k != null)); return e; };
  const icon = (d, w = 2) => { const s = document.createElementNS(NS, 'svg'), p = document.createElementNS(NS, 'path'); s.setAttribute('viewBox', '0 0 24 24'); Object.assign(s.style, {fill: 'none', stroke: 'currentColor', strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round'}); p.setAttribute('d', d); s.append(p); return s; };
  const btn = (cls, label, fn, ...kids) => { const b = el('button', cls, ...kids); b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.onclick = fn; return b; };
  const PATH = {back: 'M20 12H5M11 5l-7 7 7 7', down: 'M12 3.500v11.500M7 10.500 12 15.500l5-5M4 15v5h16v-5', check: 'M5.500 12.500l4.300 4.300 8.700-9.300', wait: 'M12 3.500a8.500 8.500 0 1 0 8.500 8.500', grid: 'M4 4h9v7H4zM17 4h3v7h-3zM4 15h4v5H4zM12 15h8v5h-8z', stack: 'M8 8h12v12H8zM4 16V4h12', play: 'M8 5l11 7-11 7z', like: 'M12 19.500S4.500 15 4.500 9.600A4 4 0 0 1 12 7.700a4 4 0 0 1 7.500 1.900C19.500 15 12 19.500 12 19.500z', rt: 'M7 17V7h9M13 4l3 3-3 3M17 7v10H8M11 20l-3-3 3-3', bm: 'M6 4h12v16l-6-4.500L6 20z'};
  const {msg} = XT_I18N, few = {format: n => new Intl.NumberFormat(XT_I18N.tag(), {notation: 'compact'}).format(n)}, full = n => n.toLocaleString();
  const BASE = `:host{all:initial}*{box-sizing:border-box;margin:0}button{font:inherit;color:inherit;border:0;background:none;padding:0;cursor:pointer}[hidden]{display:none!important}svg{width:20px;height:20px;display:block;flex:none}:focus-visible{outline:2px solid var(--ac,#1d9bf0);outline-offset:2px}`;
  const layer = (name, css, ...kids) => { const host = el('div'), root = host.attachShadow({mode: 'open'}), st = el('style'); host.dataset.xtv = name; st.textContent = BASE + css; root.append(st, ...kids); return host; };

  /* 一覧を出している間は、裏にある X の画像と動画を描かせない。描くと、見えていないのに読み込まれる。
     2026年12月29日に測ると、3ページ分の通信が約11.2MBから約1.0MBになった。投稿の高さは変わらない */
  const still = el('style'); still.textContent = 'html[data-xtv-on] main article :is(img,video){display:none!important}';
  const quiet = on => { if (on && !still.isConnected) document.head.append(still); document.documentElement.toggleAttribute('data-xtv-on', on); };

  /* 利用者が X で選んでいる色に合わせる。選択中のタブの下線か、リンクの色を読み、X の6色のうち色合いが近いものにする */
  const SIX = [[29, 155, 240], [255, 212, 0], [249, 24, 128], [120, 86, 255], [255, 122, 0], [0, 186, 124]], hue = ([r, g, b]) => { const M = Math.max(r, g, b), d = M - Math.min(r, g, b) || 1; return 60 * (M === r ? (g - b) / d + 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4) % 360; };
  function paint(e) {
    const rgb = c => { const v = c.match(/[\d.]+/g)?.map(Number); return v && v[3] !== 0 && Math.max(...v.slice(0, 3)) - Math.min(...v.slice(0, 3)) > 80 ? v.slice(0, 3) : null; }, found = [...chosen()?.querySelectorAll('*') || []].map(x => rgb(getComputedStyle(x).backgroundColor)).find(Boolean) || [...main()?.querySelectorAll('article a[href]') || []].slice(0, 80).map(x => rgb(getComputedStyle(x).color)).find(Boolean) || SIX[0];
    const far = x => { const d = Math.abs(hue(x) - hue(found)); return Math.min(d, 360 - d); }, c = SIX.reduce((a, x) => far(x) < far(a) ? x : a); e.style.setProperty('--ac', `rgb(${c})`); e.style.setProperty('--on', c === SIX[1] ? '#0f1419' : '#fff'); /* 黄色の上だけは黒い文字にする */
  }

  /* ---------- 設定 ---------- */
  let S = {...XT_SETTINGS};
  chrome.storage.local.get('settings').then(x => { S = {...S, ...x.settings}; words(); fresh(); });
  chrome.storage.onChanged.addListener((c, area) => { if (area === 'local' && c.settings) { const was = S.lang; S = {...XT_SETTINGS, ...c.settings.newValue}; if (S.lang !== was) words(); fresh(); } });

  /* 表示言語を反映する。入口のボタンは、次の route() で作り直される */
  function words() { XT_I18N.set(S.lang); entry?.remove(); entry = null; if (!ui) return; const x = ui.v.querySelector('.x'); x.lastChild.textContent = msg('close'); x.title = `${msg('close')} (Esc)`; x.setAttribute('aria-label', x.title); ui.v.setAttribute('aria-label', msg('region')); ui.st = ''; foot('wait'); }

  /* ---------- 受け取った投稿。タイムラインごとに、並び順で持つ ---------- */
  const feeds = new Map(), names = new Map(), early = [], net = {limit: null, bad: '', heard: []};
  const tabs = () => HOME.test(location.pathname) ? [...main()?.querySelectorAll('[role="tablist"] [role="tab"]') || []] : [], chosen = () => tabs().find(t => t.getAttribute('aria-selected') === 'true');
  /* 同じ文字が2回入っているタブがある。太字にしたときの幅を取るためのもの */
  const label = t => { const s = t.textContent.trim(), h = s.length / 2; return s.slice(0, h) === s.slice(h) ? s.slice(0, h) : s; };
  /* タブの値は hook.js に聞く。答えは、dispatchEvent が戻る前に届く。値を読めない以前の画面では、1番目を「おすすめ」、2番目を「フォロー中」とし、ほかは位置と名前で区別する */
  let ids = []; document.addEventListener('xtv:ids', e => { ids = JSON.parse(e.detail); });
  const raw = i => { document.dispatchEvent(new CustomEvent('xtv:tabs')); return ids[i] || ['for-you', 'following'][i] || i + ':' + label(tabs()[i]); }, idOf = t => { const id = raw(tabs().indexOf(t)); return names.get(id) ?? id; }, feed = id => { if (!feeds.has(id)) feeds.set(id, new Map()); return feeds.get(id); };
  const add = (id, L) => { const F = feed(id); for (const x of L) F.set(x.at + '_' + x.post.id, x); };
  /* どのタブのデータかは、通信の内容で決まる(hook.js の name)。選択中のタブでは決めない。応答を待つ間にタブを移ることや、リストのページで届くことがあるため。
     値を読めないタブで始まった通信だけは、そのタブの値として覚える */
  function learn(key, tab) { if (!/^(list|tag):/.test(key) || !tabs()[tab]) return; const id = raw(tab); if (/^\d+:/.test(id) && !names.has(id) && ![...names.values()].includes(key)) names.set(id, key); }
  /* ページに埋め込まれた最初の1回分は、選択中のタブに入れる。タブが画面に出る前に届いた分は、出てから入れる */
  function sort() { const t = chosen(); if (t) for (const L of early.splice(0)) add(idOf(t), L); }
  document.addEventListener('xtv:data', e => {
    const d = JSON.parse(e.detail); if (d.left != null) net.limit = {left: d.left, reset: d.reset}; net.bad = d.status === 200 ? '' : d.status === 429 ? 'limit' : 'net';
    if (d.status === 200) try { const L = XTRead.items(d.body); if (d.key) { learn(d.key, d.tab); add(d.key, L); } else if (HOME.test(location.pathname) || d.body.includes('home_timeline_urt')) { early.push(L); sort(); } } catch (x) { net.bad = 'shape'; console.warn('[X Timeline Viewer]', x); }
    net.heard.splice(0).forEach(f => f()); if (ui) redraw();
  });
  /* 別のタブでアカウントが切り替わったら、前のアカウントの投稿と、いいねなどの状態を捨てる */
  document.addEventListener('xtv:account', () => { feeds.clear(); acts.clear(); early.length = 0; net.limit = null; net.bad = ''; if (!ui) return; ui.items = []; ui.pulls = 0; redraw(true); });
  /* 設定に合わせて、並べる画像を選ぶ。同じ投稿は1回だけ出す */
  function list() {
    const t = chosen(), L = t ? [...feed(idOf(t)).values()].sort((a, b) => a.at < b.at ? 1 : a.at > b.at ? -1 : 0) : ui?.items || [], seen = new Set(), R = []; if (ui) ui.items = L; const pick = p => p?.media.filter(m => S.video || !m.video) || [];
    for (const x of L) { if (x.repost && !S.repost) continue; const p = x.post.media.length ? x.post : S.quote ? x.quote : null, M = pick(p); if (!M.length || seen.has(p.id)) continue; seen.add(p.id); if (S.unit === 'post') R.push({id: p.id, p, m: M[0], M: p.media}); else M.forEach((m, i) => R.push({id: p.id + '_' + m.n, p, m, M: [m], rest: i > 0})); }
    return R;
  }

  /* ---------- 並べ方。自作のノートアプリから写した ---------- */
  function place(R, W, H, shape, gap, near) {
    const pos = []; let y = 0;
    if (shape === 'rows') {
      /* near[i] は、i 番目が1つ前と同じ投稿か。同じ投稿の画像は、間を2pxにして寄せる */
      let row = [], s = 0, g = 0; const end = fill => { const w = W - g, h = fill ? w / s : Math.min(H, w / s); let x = 0; row.forEach(([q, e]) => { x += e; pos.push([x, y, q * h, h]); x += q * h; }); y += h + gap; row = []; s = g = 0; };
      /* 入れた場合と次の行へ送った場合で、決めた高さに近いほうを選ぶ */
      R.forEach((q, i) => { let e = row.length ? near[i] ? 2 : gap : 0; const W0 = W - g, W1 = W0 - e; if (row.length && (s + q) * H >= W1 && H * (s + q) / W1 > W0 / s / H) { end(true); e = 0; } row.push([q, e]); s += q; g += e; if (s * H + g >= W) end(true); }); if (row.length) end(false);
    } else if (shape === 'cols') {
      const c = Math.max(1, Math.round(W / (H * .95))), w = (W - gap * (c - 1)) / c, ys = Array(c).fill(0);
      for (const q of R) { const k = ys.indexOf(Math.min(...ys)), h = w / q; pos.push([k * (w + gap), ys[k], w, h]); ys[k] += h + gap; } y = Math.max(0, ...ys);
    } else {
      const c = Math.max(1, Math.floor((W + gap) / (H * .85 + gap))), w = (W - gap * (c - 1)) / c; R.forEach((_, i) => pos.push([i % c * (w + gap), Math.floor(i / c) * (w + gap), w, w])); y = Math.ceil(R.length / c) * (w + gap);
    }
    return [pos, Math.max(0, y - gap)];
  }

  /* ---------- 画面 ---------- */
  const CSS = `.v{position:fixed;inset:0;z-index:2147481500;display:flex;flex-direction:column;background:#000;color:#e7e9ea;font:400 15px/20px "Segoe UI",Meiryo,system-ui,sans-serif;font-variant-numeric:tabular-nums}.v.off{visibility:hidden;pointer-events:none}
.h{flex:none;display:flex;align-items:center;height:44px;padding:0 6px;border-bottom:1px solid rgb(255 255 255/.2)}.x{display:flex;align-items:center;gap:5px;height:32px;padding:0 14px 0 10px;border-radius:99px;background:var(--ac);color:var(--on);font-size:13px;font-weight:700;flex:none}.x:hover{filter:brightness(1.1)}.x svg{width:16px;height:16px}.t button:hover{background:rgb(231 233 234/.12)}
.t{display:flex;align-self:stretch;margin-left:6px;overflow-x:auto;scrollbar-width:none}.t button{position:relative;padding:0 14px;color:#8b98a5;font-weight:500;white-space:nowrap}.t .on{color:#e7e9ea;font-weight:700}.t .on::after{content:"";position:absolute;left:14px;right:14px;bottom:0;height:3px;border-radius:3px;background:var(--ac)}
.s{flex:1;min-height:0;overflow:hidden scroll;overscroll-behavior:contain;padding:5px;scrollbar-color:#555 #000;outline:0}.w{position:relative}
.p{position:absolute;left:0;top:0;overflow:hidden;container-type:size;background:#16181c}.l{position:absolute;inset:0;display:block}.l:focus-visible{outline-offset:-3px}.l img,.l video{width:100%;height:100%;object-fit:cover;display:block}.l video{position:absolute;inset:0;opacity:0;transition:opacity .2s}.l video.on{opacity:1}.hit{opacity:.45;transition:opacity .15s .12s}
.p.same::after{content:"";position:absolute;inset:0;border:2px solid rgb(255 255 255/.8);pointer-events:none}
.i{padding:0 2px 6px;color:#fff;font-size:13px;line-height:18px}.p:not(.al):not(:hover):not(:has(:focus-visible)):not(.cur) .i{display:none}.i p{margin-top:4px;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}.al:not(:hover):not(.cur) .i p{-webkit-line-clamp:1}
.u{display:flex;align-items:center;gap:6px;width:fit-content;max-width:100%;color:#fff;text-decoration:none;pointer-events:auto}.u img{width:24px;height:24px;border-radius:50%;flex:none}.u b{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.u:hover b{text-decoration:underline}
.f{position:absolute;inset:auto 0 0;padding:6px;pointer-events:none}.f:has(.i){padding-top:36px;background:linear-gradient(transparent,rgb(0 0 0/.5) 40%,rgb(0 0 0/.75))}.p:not(.al):not(:hover):not(:has(:focus-visible)):not(.cur) .f{padding-top:6px;background:none}.c{display:flex;flex-wrap:wrap;gap:4px}.a,.n{display:flex;align-items:center;gap:3px;padding:0 5px;border-radius:4px;background:rgb(0 0 0/.72);color:#fff;font-size:13px;line-height:20px}.a svg,.n svg{width:14px;height:14px}.a{pointer-events:auto}.a:hover{background:#000}.a.like:hover,.a.like.on{color:rgb(249 24 128)}.a.rt:hover,.a.rt.on{color:rgb(0 186 124)}.a.bm:hover,.a.bm.on{color:rgb(29 155 240)}.a.on:not(.rt) svg{fill:currentColor!important}
.w.kb{pointer-events:none}.p.cur{outline:3px solid var(--ac);z-index:1}
.n{position:absolute;left:6px;top:6px;font-weight:700;pointer-events:none}
/* 細い画像では、数が画像を隠さないよう1つだけ出し、マウスを乗せると全部出す */
@container (max-width:190px){.p:not(:hover):not(.cur) .a:nth-child(n+2):not(.on){display:none}}
/* 同じ投稿の2枚目からは、乗せたときだけ数と投稿者を出す */
.rest:not(:hover):not(:has(:focus-visible)):not(.cur) .f{display:none}
/* 小さい画像では、本文を出さない */
@container (max-width:130px) or (max-height:150px){.i p{display:none}}
.d{position:absolute;right:6px;top:6px;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgb(0 0 0/.65);color:#fff;opacity:0}.d:hover{background:#000}.p:hover .d,.cur .d,.d:focus-visible,.d.ok,.d.busy,.d.ng{opacity:1}.nosave .d{display:none}.d.ok{background:var(--ac);color:var(--on)}.d.ng{background:rgb(244 33 46)}.busy svg,.m svg{animation:r .7s linear infinite}@keyframes r{to{rotate:1turn}}
.m{min-height:76px;display:grid;place-items:center;color:#8b98a5}.m svg{width:26px;height:26px;color:var(--ac)}.m button{height:36px;padding:0 18px;border:1px solid rgb(255 255 255/.25);border-radius:99px;color:#e7e9ea;font-weight:700}.m button:hover{background:rgb(231 233 234/.12)}
.o{position:fixed;left:50%;bottom:32px;translate:-50%;padding:12px 20px;border-radius:8px;background:var(--ac);color:var(--on)}`;
  let ui = null;
  const busy = new Set(), failed = new Set(), shown = () => ui && !ui.v.classList.contains('off');
  function open() {
    if (ui || !XTSave.alive()) return; const s = el('div', 's'), w = el('div', 'w'), m = el('div', 'm'), t = el('div', 't'), o = el('div', 'o'); s.tabIndex = -1; o.hidden = true; o.setAttribute('role', 'status'); const v = el('div', 'v', el('div', 'h', btn('x', `${msg('close')} (Esc)`, shut, icon(PATH.back, 2.6), msg('close')), t), s, o); s.append(w, m); v.setAttribute('role', 'region'); v.setAttribute('aria-label', msg('region'));
    ui = {v, s, w, m, t, o, host: layer('viewer', CSS, v), on: new Map(), L: [], pos: [], from: scrollY, items: [], tab: '', pulls: 0, off: new AbortController(), eye: new IntersectionObserver(L => L.forEach(x => x.isIntersecting ? start(x.target) : stop(x.target)), {root: s, rootMargin: '-10% 0px'})}; paint(v); document.body.append(ui.host);
    const on = (n, f, c) => addEventListener(n, f, {signal: ui.off.signal, capture: c}); s.onpointermove = e => { if (e.movementX || e.movementY) bare(); }; s.onscroll = () => { fill(); ui.pulls = 0; more(); }; on('resize', () => shown() ? wide() : ui.stale = true); wide(); on('visibilitychange', () => { if (shown()) more(); }, true); on('keydown', keys, true); on('keyup', stay, true); on('keypress', stay, true); quiet(true); sort(); head(); redraw(); s.focus(); XTSave.ready().then(on => ui?.v.classList.toggle('nosave', !on));
  }
  /* 幅は、窓の大きさが変わったときだけ測り直す。詳細の画面でページのスクロールバーが消えても、並びと位置を変えないため */
  const wide = () => { ui.stale = false; ui.v.style.width = document.documentElement.clientWidth + 'px'; hold(lay); };
  /* 閉じると、X のタイムラインを開く前の位置に戻す */
  function shut() { if (!ui) return; const y = ui.from; halt(); ui.eye.disconnect(); ui.off.abort(); ui.host.remove(); ui = null; quiet(false); if (HOME.test(location.pathname)) scrollTo(0, y); }
  /* 開いている間は、X のキー操作(L でいいねなど)が裏で働かないようにする */
  const stay = e => { if (shown() && !e.ctrlKey && !e.metaKey && !e.altKey) e.stopImmediatePropagation(); };
  function keys(e) { if (!shown() || e.ctrlKey || e.metaKey || e.altKey) return; e.stopImmediatePropagation(); if (e.key === 'Escape') { e.preventDefault(); shut(); } else if (HOME.test(location.pathname)) typed(e); }
  function say(text) { const {o} = ui; o.textContent = text; o.hidden = false; clearTimeout(ui.note); ui.note = setTimeout(() => { o.hidden = true; }, 5000); }

  /* X のタブを写す。押すと、X のタブを押したことにする */
  function head() {
    const T = tabs(); if (!T.length) return; ui.bar = T[0].closest('[role="tablist"]'); const c = chosen(), sig = T.map(label).join('\n') + '\n' + T.indexOf(c); if (ui.sig === sig) return; ui.sig = sig; const id = c ? idOf(c) : '';
    ui.t.replaceChildren(...T.map((t, i) => { const b = el('button', t === c ? 'on' : '', label(t)); b.type = 'button'; b.onclick = () => { if (tabs()[i] !== chosen()) tabs()[i]?.click(); }; return b; }));
    if (id !== ui.tab) { if (ui.tab) ui.from = 0; ui.tab = id; ui.low = 0; spots.clear(); ui.pulls = 0; ui.s.scrollTop = 0; net.bad = ''; redraw(); }
  }

  const src = (m, w, h) => `${m.base}?format=${m.form}&name=${Math.max(w, h) * devicePixelRatio > 700 ? 'medium' : 'small'}`;
  const go = path => { if (HOME.test(location.pathname)) document.dispatchEvent(new CustomEvent('xtv:go', {detail: path})); }, near = path => document.dispatchEvent(new CustomEvent('xtv:near', {detail: path}));
  /* 押すと X の中で移る。Ctrl などを押しながらなら、ふつうのリンクとして開く */
  const link = (cls, path, hit, ...kids) => { const a = el('a', cls, ...kids); a.href = path; a.draggable = false; a.onclick = e => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (hit) { ui.hit = a; a.classList.add('hit'); } go(path); }; return a; };
  /* 本文から、画像などの短いリンクを除く */
  const plain = t => t.replace(/https:\/\/t\.co\/\w+/g, '').replace(/&(amp|lt|gt);/g, (_, k) => ({amp: '&', lt: '<', gt: '>'}[k])).replace(/\s+/g, ' ').trim();
  function info(p) {
    const i = el('img'), a = link('u', '/' + p.user.screen, false, i, el('b', '', p.user.name || p.user.screen)), t = plain(p.text); i.alt = ''; i.src = p.user.avatar; i.onerror = () => i.remove(); a.setAttribute('aria-label', msg('profileOf', p.user.screen));
    let w = 0; a.onpointerenter = () => { if (S.early) w = setTimeout(near, 200, '/' + p.user.screen); }; a.onpointerleave = () => clearTimeout(w); return el('div', 'i', a, t ? el('p', '', t) : null);
  }
  function tile(x) {
    const {p, m} = x, i = el('img'), path = `/${p.user.screen}/status/${p.id}`, a = link('l', path, true, i), c = el('div', 'c'), d = btn('d', '', e => { e.preventDefault(); save(x); }); i.alt = ''; i.draggable = false; i.decoding = 'async'; a.setAttribute('aria-label', msg('postOf', p.user.name));
    const many = p.media.length > 1, post = S.unit === 'post', time = m.video ? m.ms ? `${Math.floor(m.ms / 60000)}:${String(Math.round(m.ms / 1000) % 60).padStart(2, '0')}` : 'GIF' : '', n = [many && post ? icon(PATH.stack) : null, many ? post ? full(p.media.length) : S.no ? `${m.n}/${p.media.length}` : null : null, m.video ? icon(PATH.play) : null, time || null].filter(Boolean);
    const e = el('div', 'p' + (S.info === 'always' ? ' al' : '') + (x.rest ? ' rest' : ''), a, el('div', 'f', S.info === 'always' ? info(p) : null, c), n.length ? el('div', 'n', ...n) : null, d); e.x = x; e.i = i; e.d = d; e.dataset.post = p.id; e.dataset.id = x.id; e.classList.toggle('cur', !!ui.kb && ui.cur === x.id);
    /* 乗せたら、投稿者と本文を出し、同じ投稿の画像を枠で示す。200ミリ秒とどまったら、X に投稿を先に読み込ませる */
    let w = 0; const same = on => { const L = [...ui.on.values()].filter(t => t.dataset.post === p.id); if (L.length > 1 || !on) L.forEach(t => t.classList.toggle('same', on)); }, into = () => { if (!ui.kb) ui.cur = x.id; if (S.info === 'hover' && !e.querySelector('.i')) c.before(info(p)); same(true); clearTimeout(w); if (S.early) w = setTimeout(near, 200, path); }, out = () => { clearTimeout(w); if (!ui) return; if (!ui.kb && ui.cur === x.id) ui.cur = ''; same(false); };
    e.c = c; counts(e, p); e.onpointerenter = into; e.onpointerleave = out; e.addEventListener('focusin', into); e.addEventListener('focusout', out); a.onpointerdown = b => { if (!b.button) near(path); }; mark(e, x); return e;
  }
  /* ---------- いいね、リポスト、ブックマーク ---------- */
  const acts = new Map(), isOn = (p, k) => acts.get(p.id)?.[k] ?? p.did[k], setOn = (id, k, on) => { acts.set(id, {...acts.get(id), [k]: on}); ui?.on.forEach((e, i) => { const x = ui.by.get(i); if (x?.p.id === id) counts(e, x.p); }); };
  function counts(e, p) {
    e.c.replaceChildren(...['like', 'rt', 'bm'].filter(k => S[k] && p[k] != null || isOn(p, k)).map(k => { const on = isOn(p, k), n = (p[k] ?? 0) + on - p.did[k], b = btn('a ' + k + (on ? ' on' : ''), on ? msg('undo', msg(k)) : msg(k), v => { v.stopPropagation(); act(p, k); ui.s.focus({preventScroll: true}); }, icon(PATH[k]), few.format(n)); b.setAttribute('aria-pressed', on); return b; }));
  }
  /* X は見えている付近の投稿だけを置く。裏のページを通ったときに、投稿の位置を覚えておき、押すときはそこへ戻る。
     データの並び順からは推定しない。同じ投稿が何度も届き、X の画面の並びと合わないため */
  const spots = new Map(), idIn = a => { for (const l of a.querySelectorAll('a[href*="/status/"]')) { const m = l.getAttribute('href').match(/^\/\w+\/status\/(\d+)/); if (m) return m[1]; } };
  const note = id => { let hit = null; for (const a of main()?.querySelectorAll('article') || []) { const k = idIn(a); if (k) spots.set(k, a.getBoundingClientRect().top + scrollY); if (k === id) hit = a; } return hit; };
  async function walk(to, id) { const d = Math.sign(to - scrollY); while (d && ui && HOME.test(location.pathname) && (to - scrollY) * d > 2) { const y = scrollY; scrollTo(0, d > 0 ? Math.min(to, y + innerHeight * 2) : Math.max(to, y - innerHeight * 2)); await nap(70); const hit = note(id); if (hit && id) return hit; if (scrollY === y) break; } return null; }
  async function seek(id) {
    let a = note(id); if (a) return a;
    for (let i = 0; i < 3 && spots.has(id); i++) { scrollTo(0, spots.get(id) - innerHeight / 3); await nap(110); if (a = note(id)) return a; }
    /* 覚えた位置にないときは、いまの所から下、次に上へ、順に見る。一番下までは行かない。続きが読み込まれるため */
    return await walk(document.documentElement.scrollHeight - innerHeight * 2.5, id) || await walk(0, id);
  }
  const wait = new Map(); document.addEventListener('xtv:did', e => { const d = JSON.parse(e.detail); if (d.ok) setOn(d.id, d.k, d.on); wait.get(d.id + d.k)?.(d.ok); });
  /* X のボタンを代わりに押す。X への通信は、X が自分で出す */
  async function press(id, k, on) {
    const a = await seek(id); if (!a) return msg('noPost'); const B = [...a.querySelectorAll('button[aria-pressed]')], old = {like: '[data-testid="like"],[data-testid="unlike"]', rt: '[data-testid="retweet"],[data-testid="unretweet"]', bm: '[data-testid="bookmark"],[data-testid="removeBookmark"]'}[k];
    const b = a.querySelector(old) || (k === 'rt' ? B.find(b => b.getAttribute('aria-haspopup') === 'menu') : (L => L.length === 2 ? L[k === 'like' ? 0 : 1] : null)(B.filter(b => !b.hasAttribute('aria-haspopup')))); if (!b) return msg('noButton');
    const now = () => b.dataset.testid ? /^(un|remove)/.test(b.dataset.testid) : b.getAttribute('aria-pressed') === 'true'; if (now() === on) return '';
    const heard = new Promise(ok => { wait.set(id + k, ok); setTimeout(ok, 5000, null); }); b.click();
    if (k === 'rt') { let m; for (let i = 0; i < 20 && !m; i++) { await nap(50); /* 1番目がリポストか取り消し、2番目が引用。X の表示言語によらずに選ぶ */ m = document.querySelector('[data-testid="retweetConfirm"],[data-testid="unretweetConfirm"]') || document.querySelectorAll('[role="menu"] [role="menuitem"]')[0]; } if (!m) { document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true, cancelable: true})); return msg('noMenu'); } m.click(); }
    const ok = await heard; wait.delete(id + k); return ok === false || ok == null && b.isConnected && now() !== on ? msg('refused') : '';
  }
  /* 色はすぐに変え、だめだったら戻して知らせる。続けて押した分は、1つずつ順に行う */
  let line = Promise.resolve();
  function act(p, k) {
    const on = !isOn(p, k); setOn(p.id, k, on); const me = ui;
    line = line.then(async () => { if (ui !== me || !ui) return setOn(p.id, k, !on); me.acting = true; for (let i = 0; i < 80 && me.walking; i++) await nap(50); let why = ''; try { why = await press(p.id, k, on); } catch (e) { why = String(e.message || e); } me.acting = false; if (why) { setOn(p.id, k, !on); if (ui) say(msg('actFailed', on ? msg(k) : msg('undo', msg(k)), why)); } if (ui) more(); });
  }

  /* ---------- キー操作。J と K で選び、L いいね、B ブックマーク、D 保存、Enter で詳細 ---------- */
  const bare = () => { if (!ui?.kb) return; ui.kb = false; ui.w.classList.remove('kb'); ui.on.forEach(e => e.classList.remove('cur')); };
  function pick(d) {
    const {s, L, pos} = ui, top = s.scrollTop, end = top + s.clientHeight, vis = ([, y, , h]) => y + h > top + 20 && y < end - 20; let i = L.findIndex(x => x.id === ui.cur); i = i < 0 || !vis(pos[i]) ? pos.findIndex(q => q[1] >= top - 1 && vis(q)) : i + d; if (!L[i]) return more();
    ui.cur = L[i].id; ui.kb = true; ui.w.classList.add('kb'); const [, y, , h] = pos[i]; if (y < top || h > s.clientHeight) s.scrollTop = y - 4; else if (y + h > end - 10) s.scrollTop = y + h - s.clientHeight + 14; fill(); ui.on.forEach((e, id) => { const on = id === ui.cur; e.classList.toggle('cur', on); if (on && S.info === 'hover' && !e.querySelector('.i')) e.c.before(info(L[i].p)); });
  }
  function typed(e) {
    const k = e.key.toLowerCase(), x = ui.by.get(ui.cur); if (k === 'j' || k === 'k') { e.preventDefault(); return pick(k === 'j' ? 1 : -1); } if (!x || e.repeat) return; if (k === 'l') act(x.p, 'like'); else if (k === 'b') act(x.p, 'bm'); else if (k === 'd') save(x); else if (k === 'enter' && ui.kb) { e.preventDefault(); ui.on.get(x.id)?.querySelector('.l').click(); }
  }

  function mark(e, x) { const st = busy.has(x.id) ? 'busy' : x.M.every(m => XTSave.has(x.p, m)) ? 'ok' : failed.has(x.id) ? 'ng' : ''; if (e.dataset.st === st) return; e.dataset.st = st; const label = {busy: msg('saving'), ok: msg('saved'), ng: msg('saveRetry'), '': x.M.length > 1 ? msg('saveMany', x.M.length) : msg('save')}[st]; e.d.className = 'd ' + st; e.d.title = label; e.d.setAttribute('aria-label', label); e.d.replaceChildren(icon(PATH[{busy: 'wait', ok: 'check'}[st] || 'down'])); }
  const marks = () => { if (ui) ui.on.forEach((e, id) => { const x = ui.by.get(id); if (x) mark(e, x); }); };
  XTSave.subs.add(marks);
  function save(x) { if (ui?.v.classList.contains('nosave') || busy.has(x.id) || x.M.every(m => XTSave.has(x.p, m))) return; busy.add(x.id); failed.delete(x.id); marks(); XTSave.save(x.p, x.M, (n, why) => { busy.delete(x.id); if (why) { failed.add(x.id); if (ui) say(msg('saveFailed', why)); } marks(); }); }

  /* ---------- 動画の自動再生。画面内にある動画だけを、音声なしで、先頭30秒までくり返し再生する ---------- */
  const CLIP = 30, playable = e => S.play && !!e.x.m.clips?.length;
  function start(e) {
    if (e.v || !shown() || !HOME.test(location.pathname) || !e.isConnected) return; const v = e.v = el('video'), need = Math.min(e.offsetWidth, e.offsetHeight) * devicePixelRatio * .7, L = e.x.m.clips.filter(c => c[0] <= 360 || e.x.m.clips.length === 1);
    /* 表示サイズに足りる画質のうち、最も低いものを使う。短辺360pxを上限にする */
    Object.assign(v, {muted: true, loop: true, playsInline: true, disablePictureInPicture: true, src: (L.find(c => c[0] >= need) || L.at(-1) || e.x.m.clips[0])[1]}); v.tabIndex = -1; v.setAttribute('aria-hidden', 'true'); v.ontimeupdate = () => { if (v.currentTime > CLIP) v.currentTime = 0; }; v.onplaying = () => v.classList.add('on'); e.i.after(v); v.play().catch(() => {});
  }
  /* 読み込みも中断するため、src を外してから要素を削除する */
  function stop(e) { const v = e.v; if (!v) return; e.v = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove(); }
  const halt = () => ui?.on.forEach(stop), watch = () => { if (!ui) return; ui.eye.disconnect(); ui.on.forEach(e => { if (playable(e)) ui.eye.observe(e); else stop(e); }); };
  const drop = e => { ui.eye.unobserve(e); stop(e); e.remove(); };

  /* 見えている範囲と、上下1画面分だけを置く */
  function fill() {
    const {s, w, L, pos, on} = ui, a = s.scrollTop - s.clientHeight, b = s.scrollTop + s.clientHeight * 2, keep = new Set(), P = [];
    pos.forEach(([x, y, c, d], k) => { if (y + d < a || y > b) return; const t = L[k]; keep.add(t.id); let e = on.get(t.id); if (!e) { e = tile(t); on.set(t.id, e); w.append(e); if (playable(e)) ui.eye.observe(e); P.push(t.p); } e.style.transform = `translate(${x}px,${y}px)`; e.style.width = c + 'px'; e.style.height = d + 'px'; const u = src(t.m, c, d); if (e.i.src !== u && !e.i.src.includes('name=medium')) e.i.src = u; });
    on.forEach((e, id) => { if (!keep.has(id)) { drop(e); on.delete(id); } }); if (P.length) XTSave.ask(P);
  }
  function lay() { const {s, w, L} = ui, W = w.clientWidth; if (!W) return; let y; [ui.pos, y] = place(L.map(x => Math.max(.3, Math.min(x.m.w / x.m.h, 5))), W, S.size, S.shape, 8, L.map((x, i) => i > 0 && L[i - 1].p.id === x.p.id)); w.style.height = y + 'px'; fill(); }
  /* 並びが変わっても、画面の上端に見えている画像を同じ高さに保つ */
  function hold(f) {
    const {s, L, pos} = ui, k = s.scrollTop > 10 ? pos.findIndex(p => p[1] + p[3] > s.scrollTop) : -1, a = L[k], gap = a && pos[k][1] - s.scrollTop; f(); if (!a) return;
    let n = ui.L.findIndex(x => x.id === a.id); if (n < 0) n = ui.L.findIndex(x => x.p.id === a.p.id); if (n >= 0) { s.scrollTop = ui.pos[n][1] - gap; fill(); }
  }
  function redraw(all) { hold(() => { if (all) { ui.on.forEach(drop); ui.on.clear(); } ui.L = list(); ui.by = new Map(ui.L.map(x => [x.id, x])); lay(); }); more(); }
  const fresh = () => { if (ui) redraw(true); };

  /* ---------- 続きの読み込み。裏にある X のページを一番下までスクロールし、X に読み込ませる ---------- */
  const nap = ms => new Promise(r => setTimeout(r, ms)), tight = () => net.limit && net.limit.left <= 5 && net.limit.reset * 1000 > Date.now(), hear = ms => new Promise(ok => { const t = setTimeout(() => ok(false), ms); net.heard.push(() => { clearTimeout(t); ok(true); }); });
  const STOP = 6; /* 画像がないタイムラインで、読み込み続けないための上限。スクロールすると数え直す */
  async function more() {
    const me = ui; if (!me || me.pulling) return; me.pulling = true; let quiet = 0;
    const want = () => ui === me && shown() && HOME.test(location.pathname) && !document.hidden && me.s.scrollHeight - me.s.scrollTop - me.s.clientHeight < me.s.clientHeight && !me.acting;
    while (want() && me.pulls < STOP && quiet < 3 && !tight() && !net.bad) { foot('wait'); me.pulls++; const w = hear(3000); me.walking = true; /* 一度通った所は飛ばす */ scrollTo(0, Math.max(0, (me.low || 0) - 300)); await nap(70); note(); await walk(document.documentElement.scrollHeight - innerHeight); if (HOME.test(location.pathname)) scrollTo(0, document.documentElement.scrollHeight); me.low = scrollY; me.walking = false; quiet = await w ? 0 : quiet + 1; await nap(150); }
    me.pulling = false; if (ui === me) foot(tight() || net.bad === 'limit' ? 'limit' : net.bad ? 'bad' : want() ? 'more' : 'wait');
  }
  function foot(st) {
    if (ui.st === st) return; ui.st = st; const b = el('button', '', msg('more')); b.type = 'button'; b.onclick = () => { ui.pulls = 0; net.bad = ''; more(); };
    const at = net.limit?.reset ? msg('resumeAt', new Date(net.limit.reset * 1000).toTimeString().slice(0, 5)) : ''; ui.m.replaceChildren(...{wait: [icon(PATH.wait)], more: [b], limit: [msg('limited', at)], bad: [net.bad === 'shape' ? msg('badShape') : msg('badLoad'), b]}[st]);
  }

  /* ---------- 入口のボタンと、画面の切り替わり ---------- */
  let entry = null, again = 0;
  const spot = css => { const [ac, on] = ['--ac', '--on'].map(k => entry.style.getPropertyValue(k)); entry.style.cssText = css; entry.style.setProperty('--ac', ac); entry.style.setProperty('--on', on); };
  function button() {
    if (!HOME.test(location.pathname) || !main() || !tabs().length) { entry?.remove(); return; }
    entry ||= layer('entry', `:host{display:block}button{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 14px 0 10px;border-radius:99px;background:var(--ac);color:var(--on);font:700 13px/20px "Segoe UI",Meiryo,system-ui,sans-serif;white-space:nowrap}button:hover{filter:brightness(1.1)}svg{width:17px;height:17px}:host(.mini) button{width:44px;height:44px;padding:0;justify-content:center}:host(.mini) svg{width:22px;height:22px}:host(.mini) span{display:none}`, btn('', msg('open'), open, icon(PATH.grid), el('span', '', msg('open'))));
    if (!entry.isConnected || !entry.style.getPropertyValue('--ac')) again = 5; if (again > 0) { again--; paint(entry); } /* X が描き終わるまで、色を読み直す */
    /* X の要素に重ならないよう、X のメニューかサイドバーの中に挿入する。どちらにも挿入できないときだけ、何もない場所に固定表示する */
    const c = tabs()[0].closest('[role="tablist"]').getBoundingClientRect(), size = innerWidth + 'x' + innerHeight, L = under(c, size), R = L ? null : below(c); seat = L && size;
    entry.classList.toggle('mini', !!L && L.post.width < 120);
    if (L) { if (L.at.nextElementSibling !== entry) L.at.after(entry); spot(`position:relative;left:${shift}px;margin:2px 0 0`); align(L.post); }
    else if (R) { if (R.previousElementSibling !== entry) R.before(entry); spot('margin:4px 0 12px'); }
    else { if (entry.parentElement !== document.body) document.body.append(entry); spot(innerWidth - c.right > 220 ? `position:fixed;z-index:1;top:12px;left:${c.right + 62}px` : 'position:fixed;z-index:1;right:16px;bottom:88px'); }
  }
  /* 左メニューの「ポストする」ボタンの下。次のボタンとの間に空きがあるときだけ使う。挿入後は、ウィンドウの大きさが変わるまで判定し直さない */
  let seat = '', shift = 0;
  /* X の画面構成はアカウントによって違い、子要素のそろえ方も違う。挿入した後の位置を測り、「ポストする」との差だけ動かす。幅が狭いときは中心、広いときは左端をそろえる */
  function align(p) {
    const b = entry.shadowRoot.querySelector('button').getBoundingClientRect(), d = p.width < 120 ? p.left + p.width / 2 - b.left - b.width / 2 : p.left - b.left;
    if (b.width && Math.abs(d) >= .5) { shift += d; entry.style.left = shift + 'px'; }
  }
  function under(c, size) {
    const post = [...document.querySelectorAll('[data-testid="SideNav_NewTweet_Button"],a[href="/compose/post"]')].find(e => { const r = e.getBoundingClientRect(); return r.width && r.height < 80 && r.right <= c.left + 8; }); if (!post) return null; let at = post; while (at.parentElement && [...at.parentElement.children].filter(e => e !== entry).length === 1) at = at.parentElement;
    const p = post.getBoundingClientRect(), hit = {at, post: p}; if (at.nextElementSibling === entry && seat === size) return hit;
    const next = Math.min(innerHeight, ...[...document.querySelectorAll('a[href],button')].map(e => e.getBoundingClientRect()).filter(r => r.width && r.left < c.left && r.top >= p.bottom).map(r => r.top)); return next - p.bottom >= (p.width < 120 ? 66 : 54) ? hit : null;
  }
  /* 右サイドバーの、検索欄の次の要素。検索欄は固定表示なので、その下端より下から始まる最初の要素を探す */
  function below(c) {
    const f = [...document.querySelectorAll('form[role="search"],[role="search"],input[role="combobox"]')].find(e => { const r = e.getBoundingClientRect(); return r.width && r.left >= c.right; }); if (!f) return null; const w = f.getBoundingClientRect();
    for (let e = f; e.parentElement && e.parentElement !== document.body; e = e.parentElement) { const n = [...e.parentElement.children].filter(k => k !== entry && !k.contains(f)).find(k => { const r = k.getBoundingClientRect(); return r.height > 40 && r.left >= c.right && getComputedStyle(k).position !== 'fixed' && k.querySelector('a,button,h2,[role="heading"]'); }); if (n && n.getBoundingClientRect().width >= w.width * .8) return n; } return null;
  }
  function route() {
    if (!XTSave.alive()) { clearInterval(timer); entry?.remove(); shut(); return; } if (early.length) sort(); button(); if (!ui) return;
    const at = HOME.test(location.pathname), was = shown(); if (!at) { if (was && !ui.leave) leave(); return; } quiet(true); ui.leave = 0; ui.hit?.classList.remove('hit'); ui.v.classList.remove('off'); head();
    if (!was) { if (ui.stale) wide(); redraw(); watch(); XTSave.ask([...ui.on.keys()].map(id => ui.by.get(id)?.p).filter(Boolean), true); ui.s.focus({preventScroll: true}); }
  }
  /* URL が変わってから X が詳細を描くまで、0.4〜0.5秒かかる。その間に裏のタイムラインが見えないよう、X がタブを消すまで一覧を残す。3秒たったら待たずに隠す */
  function leave() {
    const me = ui, from = me.leave = performance.now(), wait = () => { if (ui !== me || me.leave !== from) return; if (!me.bar?.isConnected || !me.bar.getClientRects().length || performance.now() - from > 3000) { me.leave = 0; me.v.classList.add('off'); halt(); quiet(false); return; } document.hidden ? setTimeout(wait, 100) : requestAnimationFrame(wait); }; wait();
  }
  const timer = setInterval(route, 300); globalThis.navigation?.addEventListener('currententrychange', () => route()); addEventListener('popstate', () => setTimeout(route));
})();
