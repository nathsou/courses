/** Minimal writers for the two binary formats an EPUB needs: ZIP archives and small greyscale PNGs. */
import { crc32, deflateRawSync, deflateSync } from 'node:zlib';

/** entries: [name, Buffer | string][]. The first one (the EPUB `mimetype`) is stored, the rest deflated. */
export function zip(entries) {
  const parts = [], directory = [];
  let offset = 0;
  entries.forEach(([name, content], i) => {
    const raw = Buffer.from(content), path = Buffer.from(name);
    const stored = i === 0 || /\.(png|jpg)$/.test(name);
    const body = stored ? raw : deflateRawSync(raw, { level: 9 });
    const h = Buffer.alloc(26);
    h.writeUInt16LE(20, 0);
    h.writeUInt16LE(0x0800, 2); // UTF-8 names
    h.writeUInt16LE(stored ? 0 : 8, 4);
    h.writeUInt16LE(0, 6); // a fixed date (1 January 2000) keeps builds reproducible
    h.writeUInt16LE((20 << 9) | (1 << 5) | 1, 8);
    h.writeUInt32LE(crc32(raw), 10);
    h.writeUInt32LE(body.length, 14);
    h.writeUInt32LE(raw.length, 18);
    h.writeUInt16LE(path.length, 22);
    parts.push(Buffer.from('PK\x03\x04', 'latin1'), h, path, body);
    const tail = Buffer.alloc(14);
    tail.writeUInt32LE(offset, 10);
    directory.push(Buffer.concat([Buffer.from('PK\x01\x02\x14\x00', 'latin1'), h, tail, path]));
    offset += 30 + path.length + body.length;
  });
  const dir = Buffer.concat(directory), end = Buffer.alloc(22);
  end.write('PK\x05\x06', 'latin1');
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}

/** Encode 8-bit grey pixels as a 16-level PNG: what an e-ink screen can show, at a fraction of the size. */
export function greyPng(pixels, width, height) {
  const stride = Math.ceil(width / 2), raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) raw[y * (stride + 1) + 1 + (x >> 1)] |= Math.round(pixels[y * width + x] / 17) << (x & 1 ? 0 : 4);
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type, 'latin1'), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(height, 4);
  head[8] = 4;
  return Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', head), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
