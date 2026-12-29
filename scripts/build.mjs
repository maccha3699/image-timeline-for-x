// extension/ を ZIP にする。日時と並び順を固定するので、同じソースからは、いつ、どのPCで作っても同じ中身になる。
//   node scripts/build.mjs                     dist/ に ZIP と SHA256SUMS を作る
//   node scripts/build.mjs --install <フォルダ>  Chrome に読み込ませるフォルダへ写す
import {readFileSync, readdirSync, writeFileSync, mkdirSync, cpSync, existsSync, rmSync} from 'node:fs';
import {join, dirname, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {crc32} from 'node:zlib';
import {createHash} from 'node:crypto';

const HOME = join(dirname(fileURLToPath(import.meta.url)), '..'), SRC = join(HOME, 'extension'), NAME = 'image-timeline-for-x', {version, name} = JSON.parse(readFileSync(join(SRC, 'manifest.json'), 'utf8'));
const files = readdirSync(SRC, {recursive: true, withFileTypes: true}).filter(e => e.isFile()).map(e => join(e.parentPath, e.name)).map(p => [p.slice(SRC.length + 1).replaceAll('\\', '/'), p]).sort(([a], [b]) => a < b ? -1 : 1);

export function zip(list) {
  const parts = [], dir = []; let at = 0;
  for (const [n, data] of list) {
    const nm = Buffer.from(n), h = Buffer.alloc(30), c = Buffer.alloc(46), crc = crc32(data);
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt16LE(0x0800, 6); h.writeUInt16LE(0x21, 12); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nm.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(20, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(at, 42); parts.push(h, nm, data); dir.push(c, nm); at += 30 + nm.length + data.length;
  }
  const d = Buffer.concat(dir), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(list.length, 8); e.writeUInt16LE(list.length, 10); e.writeUInt32LE(d.length, 12); e.writeUInt32LE(at, 16); return Buffer.concat([...parts, d, e]);
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const k = process.argv.indexOf('--install');
  if (k > 0) {
    const to = resolve(process.argv[k + 1] || ''), old = join(to, 'manifest.json'); if (!process.argv[k + 1]) throw new Error('写す先のフォルダを書く');
    /* 別のものが入ったフォルダを消さないよう、この拡張機能が入っているときだけ入れ替える */
    if (existsSync(to) && readdirSync(to).length) { if (!existsSync(old) || JSON.parse(readFileSync(old, 'utf8')).key !== JSON.parse(readFileSync(join(SRC, 'manifest.json'), 'utf8')).key) throw new Error(`別のものが入っている: ${to}`); rmSync(to, {recursive: true}); }
    mkdirSync(to, {recursive: true}); cpSync(SRC, to, {recursive: true}); console.log(`${NAME} ${version} -> ${to}`);
  } else {
    const out = join(HOME, 'dist'), f = `${NAME}-${version}.zip`, z = zip(files.map(([n, p]) => [`${NAME}/${n}`, readFileSync(p)])), sum = createHash('sha256').update(z).digest('hex');
    mkdirSync(out, {recursive: true}); writeFileSync(join(out, f), z); writeFileSync(join(out, 'SHA256SUMS'), `${sum}  ${f}\n`); console.log(`${sum}  ${f}`);
  }
}
