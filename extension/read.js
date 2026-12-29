/* タイムラインのデータから、並び順のまま投稿を取り出す。形が変わったら、直すのはこのファイルだけ。
   media()、user()、post() は 自作の別の拡張機能(Save from X and pixiv to Eagle)から写した。
   写していないもの: 並び順、リポスト、引用、広告の見分け。元のファイルは、投稿を並び順なしで集める */
const XTRead = (() => {
  const num = (...v) => v.find(x => Number.isFinite(x)) ?? null, str = (...v) => v.find(x => typeof x === 'string' && x) ?? '';
  const when = id => Number((BigInt(id) >> 22n) + 1288834974657n), un = t => t?.tweet || t;
  function media(m, i) {
    const [, base, ext] = str(m.media_url_https).match(/^(.+)\.(\w+)$/) || []; if (!base) return null;
    const video = m.type !== 'photo', all = video ? (m.video_info?.variants || []).filter(v => /mp4/.test(v.content_type ?? v.url) && v.url).sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0)) : [], best = all[0]; if (video && !best) return null;
    return {n: i + 1, key: str(m.media_key, m.id_str && `${{photo: 3, video: 7, animated_gif: 16}[m.type] || 0}_${m.id_str}`), type: str(m.type), ms: num(m.video_info?.duration_millis), video, w: num(m.original_info?.width) || 1, h: num(m.original_info?.height) || 1, base, ext: video ? 'mp4' : ext, form: ext, /* 画質の低い順の [短辺のピクセル数, URL] */ clips: all.map(v => [Math.min(...(v.url.match(/\/(\d+)x(\d+)\//)?.slice(1).map(Number) || [0])), v.url]).reverse(), url: video ? best.url : `${base}?format=${ext}&name=orig`};
  }
  function user(u) {
    if (!u) return null; const l = u.legacy || {};
    return {id: str(u.rest_id), screen: str(u.core?.screen_name, l.screen_name), name: str(u.core?.name, l.name), avatar: str(u.avatar?.image_url, l.profile_image_url_https), bio: u.profile_bio?.description ?? l.description ?? null, location: u.location?.location ?? l.location ?? null, followers: num(u.relationship_counts?.followers, l.followers_count), links: Object.fromEntries((l.entities?.description?.urls || u.profile_bio?.entities?.description?.urls || []).map(x => [x.url, x.expanded_url]))};
  }
  function post(t) {
    if (!/^\d+$/.test(t?.rest_id || '')) return null; const l = t.legacy || {}, c = t.counts || {}, d = t.details || {}, M = t.media_entities2 || l.extended_entities?.media || [];
    return {id: t.rest_id, user: user(t.core?.user_results?.result), text: str(t.note_tweet?.note_tweet_results?.result?.text, d.full_text, l.full_text), urls: Object.fromEntries((t.url_entities || l.entities?.urls || []).filter(x => x.url && x.expanded_url).map(x => [x.url, x.expanded_url])), at: when(t.rest_id), heard: new Date().toISOString(), like: num(c.favorite_count, l.favorite_count), rt: num(c.retweet_count, l.retweet_count), quote: num(c.quote_count, l.quote_count), reply: num(c.reply_count, l.reply_count), bm: num(c.bookmark_count, l.bookmark_count), did: {like: !!(t.perspective?.favorited ?? l.favorited), rt: !!(t.perspective?.retweeted ?? l.retweeted), bm: !!(t.perspective?.bookmarked ?? l.bookmarked)}, view: +(t.views?.count ?? NaN) || null, replyTo: str(t.reply_to_results?.rest_id, l.in_reply_to_status_id_str), replyUser: str(t.reply_to_user_results?.rest_id, l.in_reply_to_user_id_str), talk: str(l.conversation_id_str), count: M.length, media: M.map(media).filter(Boolean)};
  }
  const good = p => p?.user?.screen ? p : null;
  /* 1件は {at: 並び順, post: 投稿, repost: リポストか, quote: 引用元の投稿}。リポストは、元の投稿者の投稿として返す */
  function items(body) {
    const L = [];
    (function walk(o, at) {
      if (!o || typeof o !== 'object') return; at = o.sort_index ?? o.sortIndex ?? at; if (/^promoted/i.test(o.entry_id ?? o.entryId ?? '')) return;
      if (o.tweet_results) { if (o.promotedMetadata || o.promoted_metadata) return; const t = un(o.tweet_results.result), r = un((t?.legacy?.retweeted_status_results ?? t?.legacy?.retweeted_status_result ?? t?.retweeted_status_result)?.result), s = r || t, p = good(post(s)); if (p) L.push({at: BigInt(at || 0), post: p, repost: !!r, quote: good(post(un((s.quoted_tweet_results ?? s.quoted_status_result)?.result)))}); return; }
      Object.values(o).forEach(x => walk(x, at));
    })(JSON.parse(body).data, 0);
    return L;
  }
  return {items};
})();
