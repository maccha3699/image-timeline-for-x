// 拡張機能のコードが、README に書いた範囲から外れていないかを調べる。外れていれば、理由を出して失敗する。
// 使う人が自分の手元で実行できるよう、外部のライブラリを使わない。
import {readFileSync, readdirSync} from 'node:fs';
import {join, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', 'extension'), bad = [], fail = (f, why) => bad.push(`${f}: ${why}`), same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const read = f => readFileSync(join(ROOT, f), 'utf8'), all = readdirSync(ROOT, {recursive: true, withFileTypes: true}).filter(e => e.isFile()).map(e => join(e.parentPath, e.name).slice(ROOT.length + 1).replaceAll('\\', '/')).sort();

// 1. ファイルは、この一覧にあるものだけ
const FILES = ['_locales/en/messages.json', '_locales/ja/messages.json', '_locales/zh_CN/messages.json', 'hook.js', 'icons/128.png', 'icons/16.png', 'icons/32.png', 'icons/48.png', 'icons/icon.svg', 'manifest.json', 'messages.js', 'read.js', 'save.js', 'settings-values.js', 'settings.css', 'settings.html', 'settings.js', 'sw.js', 'viewer.js'];
if (!same(all, [...FILES].sort())) fail('extension/', `ファイルの一覧が違う: ${all.filter(f => !FILES.includes(f)).concat(FILES.filter(f => !all.includes(f)).map(f => '-' + f))}`);

// 2. 権限は storage だけ。動く場所は x.com だけ。拡張機能のページと裏側は、ブラウザの制限(CSP)で通信できない
const m = JSON.parse(read('manifest.json')), KEYS = ['action', 'background', 'content_scripts', 'content_security_policy', 'default_locale', 'description', 'icons', 'key', 'manifest_version', 'minimum_chrome_version', 'name', 'options_ui', 'permissions', 'short_name', 'version'];
if (!same(Object.keys(m).sort(), KEYS)) fail('manifest.json', '項目が増えたか減った');
if (!same(m.permissions, ['storage'])) fail('manifest.json', '権限が storage だけではない');
if (!m.content_scripts.every(c => same(c.matches, ['https://x.com/*']))) fail('manifest.json', 'x.com 以外で動く');
const csp = m.content_security_policy.extension_pages; for (const x of ["default-src 'none'", "script-src 'self'", "connect-src 'none'"]) if (!csp.includes(x)) fail('manifest.json', `CSP に ${x} がない`);
if (/unsafe|https?:/.test(csp)) fail('manifest.json', 'CSP がゆるい');

// 3. 通信、文字列からの実行、Cookie などを使わない。注釈は除いて調べる
const BAN = {'文字列からの実行': /\beval\b|\bFunction\s*\(|\bimportScripts\b|\bimport\s*\(|set(?:Timeout|Interval)\s*\(\s*['"`]/, 'HTML の差し込み': /innerHTML|outerHTML|insertAdjacentHTML|document\.write|createContextualFragment|DOMParser/, '通信': /sendBeacon|WebSocket|EventSource|WebTransport|RTCPeerConnection|new\s+XMLHttpRequest|new\s+Request|new\s+(?:Shared)?Worker/, 'Cookie とほかの保存先': /\bcookie|localStorage|sessionStorage|indexedDB|\bcaches\b/i, '名前を組み立てた呼び出し': /\b(?:window|globalThis|self|chrome)\s*\[/, '入力の読み取り': /clipboard|\binput\.value\b|password/i, '自分のPCのパス': /[A-Z]:[\\/]+Users/i};
const js = FILES.filter(f => f.endsWith('.js')), code = Object.fromEntries(js.map(f => [f, read(f).replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')]));
for (const [f, c] of Object.entries(code)) {
  for (const [name, re] of Object.entries(BAN)) { const x = c.match(re); if (x) fail(f, `${name}: ${x[0]}`); }
  for (const [, u] of c.matchAll(/https?:\/\/([^\s'"`)\\/]+)/g)) if (!['www.w3.org'].includes(u)) fail(f, `外部のURL: ${u}`);
  for (const [, api] of c.matchAll(/\bchrome\??\.(\w+)/g)) if (!['runtime', 'storage', 'i18n'].includes(api)) fail(f, `使わないはずの API: chrome.${api}`);
}
// 4. fetch と XMLHttpRequest に触れるのは、X の応答の写しを取る hook.js だけ。受け取った引数をそのまま元の関数に渡す
for (const f of js) if (f !== 'hook.js' && /\bfetch\b|XMLHttpRequest/.test(code[f])) fail(f, 'fetch か XMLHttpRequest に触れている');
if (!same(code['hook.js'].match(/\bfetch\b/g), ['fetch', 'fetch'])) fail('hook.js', 'fetch の使い方が変わった');
for (const s of ['F.apply(this, arguments)', 'S.apply(this, arguments)', 'O.apply(this, arguments)']) if (code['hook.js'].split(s).length !== 2) fail('hook.js', `${s} が1つではない`);
if (/chrome\b/.test(code['hook.js'])) fail('hook.js', '拡張機能の機能に触れている');

// 5. HTML に、外の読み込みと、その場に書いたスクリプトがない
const html = read('settings.html'); if (/https?:|\son\w+=|<script(?![^>]*\ssrc="[\w-]+\.js")/.test(html)) fail('settings.html', '外の読み込みか、その場に書いたスクリプトがある');

// 6. 文言: 3つの言語でキーと置換箇所が一致し、コードが参照するキーが存在する。_locales/ には manifest.json が参照する文言だけを置く
const LANGS = ['ja', 'en', 'zh_CN'], T = vm.runInNewContext(read('messages.js') + ';XT_MESSAGES', {chrome: {i18n: {getUILanguage: () => 'en'}}}), keys = Object.keys(T.ja), holes = t => [...new Set(t.match(/\$\d/g) || [])].sort(), text = Object.entries(code).filter(([f]) => f !== 'messages.js').map(([, c]) => c).join('\n') + html;
if (!same(Object.keys(T), LANGS)) fail('messages.js', '言語の一覧が違う');
for (const l of LANGS) { if (!same(Object.keys(T[l]), keys)) fail('messages.js', `${l} のキーが違う`); for (const k of keys) if (!T[l][k] || !same(holes(T[l][k]), holes(T.ja[k]))) fail('messages.js', `${l} の ${k} の置換箇所が違う`); const d = JSON.parse(read(`_locales/${l}/messages.json`)); if (!same(Object.keys(d), ['name', 'description', 'settings']) || d.name.message !== T[l].name) fail('_locales', `${l} の文言が違う`); }
for (const k of keys) if (!new RegExp(`['"]${k}['"]`).test(text)) fail('messages.js', `使っていない文言: ${k}`);
for (const [, k] of text.matchAll(/(?:msg\('|data-(?:msg|label)=")(\w+)['"]/g)) if (!keys.includes(k)) fail('messages.js', `ない文言: ${k}`);

if (bad.length) { console.error(bad.join('\n')); process.exit(1); } console.log(`OK: ${FILES.length} files, permissions: storage, site: https://x.com/, no network code`);
