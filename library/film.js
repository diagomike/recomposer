/* A drawing becomes an mp4, picture by picture, here in the browser. Nothing is recorded while it plays, so no picture is ever missing. */
{
  const bytes = (...n) => Uint8Array.from(n), two = n => bytes(n >> 8 & 255, n & 255), four = n => bytes(n >>> 24, n >> 16 & 255, n >> 8 & 255, n & 255), letters = s => Uint8Array.from(s, c => c.charCodeAt(0)), nothing = n => new Uint8Array(n);
  const join = all => { const out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let at = 0; for (const b of all) { out.set(b, at); at += b.length } return out }, box = (name, ...x) => { const body = join(x); return join([four(body.length + 8), letters(name), body]) }, SQUARE = join([0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].map(four));
  const COLOUR = { primaries: { bt709: 1, bt470bg: 5, smpte170m: 6 }, transfer: { bt709: 1, smpte170m: 6, 'iec61966-2-1': 13 }, matrix: { bt709: 1, bt470bg: 5, smpte170m: 6 } };
  // samples: [{ data, key }], each of them shown equally long
  window.mp4 = ({ width, height, rate, setup, colour = {}, samples }) => {
    const n = samples.length, unit = rate*512, ms = Math.round(n/rate*1000), keys = samples.flatMap((s, i) => s.key ? [four(i + 1)] : []), nclx = ['primaries', 'transfer', 'matrix'].map(k => two(COLOUR[k][colour[k]] ?? 1));
    const film = at => box('moov', box('mvhd', nothing(12), four(1000), four(ms), four(0x10000), two(0x100), nothing(10), SQUARE, nothing(24), four(2)),
      box('trak', box('tkhd', four(3), nothing(8), four(1), nothing(4), four(ms), nothing(16), SQUARE, four(width*65536), four(height*65536)),
        box('mdia', box('mdhd', nothing(12), four(unit), four(n*512), two(0x55c4), two(0)), box('hdlr', nothing(8), letters('vide'), nothing(12), letters('Recomposer\0')),
          box('minf', box('vmhd', four(1), nothing(8)), box('dinf', box('dref', nothing(4), four(1), box('url ', four(1)))),
            box('stbl', box('stsd', nothing(4), four(1), box('avc1', nothing(6), two(1), nothing(16), two(width), two(height), four(0x480000), four(0x480000), nothing(4), two(1), nothing(32), two(24), two(65535), box('avcC', setup), box('colr', letters('nclx'), ...nclx, bytes(colour.fullRange ? 128 : 0)))),
              box('stts', nothing(4), four(1), four(n), four(512)), box('stss', nothing(4), four(keys.length), ...keys), box('stsc', nothing(4), four(1), four(1), four(n), four(1)), box('stsz', nothing(8), four(n), ...samples.map(s => four(s.data.length))), box('stco', nothing(4), four(1), four(at)))))));
    const type = box('ftyp', letters('isom'), four(512), letters('isomiso2avc1mp41')), at = type.length + film(0).length + 8; return join([type, film(at), box('mdat', ...samples.map(s => s.data))]) };

  window.film = async ({ W, H, seconds, draw }, tell = () => {}, rate = 60) => {
    const how = { codec: 'avc1.64002a', width: W, height: H, framerate: rate, bitrate: 14e6, latencyMode: 'quality', avc: { format: 'avc' } }; if (!window.VideoEncoder || !(await VideoEncoder.isConfigSupported(how)).supported) throw new Error('This browser cannot make videos. Open this page in Chrome or Edge.');
    const c = new OffscreenCanvas(W, H), x = c.getContext('2d', { alpha: false }), samples = [], n = Math.round(seconds*rate); let setup, broke, last = -1;
    const enc = new VideoEncoder({ output(chunk, more) { const data = new Uint8Array(chunk.byteLength); chunk.copyTo(data); if (chunk.timestamp <= last) broke = new Error('The pictures came out of order.'); last = chunk.timestamp; samples.push({ data, key: chunk.type === 'key' }); setup ??= more?.decoderConfig }, error: e => broke = e }); enc.configure(how);
    for (let i = 0; i < n && !broke; i++) {
      draw(x, i/rate); const f = new VideoFrame(c, { timestamp: Math.round(i*1e6/rate), duration: Math.round(1e6/rate) }); enc.encode(f, { keyFrame: i % (rate*2) === 0 }); f.close(); if (i % 6 === 0) tell(i/n);
      while (enc.encodeQueueSize > 6 && !broke) await new Promise(ok => enc.addEventListener('dequeue', ok, { once: true })) }
    if (!broke) await enc.flush(); if (broke) throw broke; enc.close(); const d = setup.description; return new Blob([mp4({ width: W, height: H, rate, samples, setup: new Uint8Array(d.buffer ?? d, d.byteOffset ?? 0, d.byteLength), colour: setup.colorSpace ?? {} })], { type: 'video/mp4' }) };
}
