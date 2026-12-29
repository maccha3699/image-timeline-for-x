// タイムラインのデータの読み取りを、作り物のデータで確かめる
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {zip} from '../scripts/build.mjs';

const {items} = vm.runInNewContext(readFileSync(new URL('../extension/read.js', import.meta.url), 'utf8') + ';XTRead');
const ID = n => String(2137000000000000000n + BigInt(n)), user = s => ({user_results: {result: {rest_id: '1', core: {screen_name: s, name: s}}}}), photo = n => ({type: 'photo', media_key: `3_${n}`, media_url_https: `https://pbs.twimg.com/media/${n}.jpg`, original_info: {width: 800, height: 1200}});
const post = (n, s, more = {}) => ({rest_id: ID(n), core: user(s), counts: {favorite_count: n}, details: {full_text: 't'}, media_entities2: [photo('a' + n)], ...more});
const page = (...L) => JSON.stringify({data: {home: {home_timeline_urt: {instructions: [{entries: L.map(([result, id = 'tweet-1'], i) => ({entry_id: id, sort_index: String(100 - i), content: {itemContent: {tweet_results: {result}}}}))}]}}}});

test('新しい形の投稿を、並び順のまま読む', () => { const L = items(page([post(1, 'a')], [post(2, 'b')])); assert.deepEqual([...L].map(x => [x.post.id, x.post.user.screen, x.post.like, x.post.media.length]), [[ID(1), 'a', 1, 1], [ID(2), 'b', 2, 1]]); assert.ok(L[0].at > L[1].at); });
test('リポストは、元の投稿者の投稿として1件だけ読む', () => { const L = items(page([post(3, 'reposter', {legacy: {retweeted_status_results: {result: post(4, 'author')}}})])); assert.equal(L.length, 1); assert.equal(L[0].post.user.screen, 'author'); assert.equal(L[0].repost, true); });
test('広告は読まない', () => assert.equal(items(page([post(5, 'ad'), 'promoted-tweet-5'])).length, 0));
test('引用元は、別に持つ', () => { const [x] = items(page([post(6, 'a', {media_entities2: [], quoted_tweet_results: {result: post(7, 'b')}})])); assert.equal(x.post.media.length, 0); assert.equal(x.quote.user.screen, 'b'); });
test('表示が制限された投稿も読む', () => assert.equal(items(page([{__typename: 'TweetWithVisibilityResults', tweet: post(8, 'a')}])).length, 1));
test('以前の形の投稿も読む', () => { const [x] = items(page([{rest_id: ID(9), core: {user_results: {result: {rest_id: '1', legacy: {screen_name: 'old', name: 'old'}}}}, legacy: {full_text: 't', favorite_count: 3, favorited: true, extended_entities: {media: [photo('z')]}}}])); assert.deepEqual([x.post.user.screen, x.post.like, x.post.did.like, x.post.media.length], ['old', 3, true, 1]); });
test('同じ中身からは、同じ ZIP ができる', () => { const L = [['a.txt', Buffer.from('a')], ['b.txt', Buffer.from('b')]]; assert.deepEqual(zip(L), zip(L)); });
