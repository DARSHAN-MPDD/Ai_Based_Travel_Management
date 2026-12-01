/**
 * Patch utility: fix Commons filename parsing for unscaled originals, re-fetch
 * missing licence metadata, and add the one region without a Wikipedia lead
 * image (Puducherry) using a curated Commons photograph.
 *
 * Run: node backend/fix-state-images.js
 */
const fs = require('fs');
const path = require('path');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const IMG_HEADERS = { 'User-Agent': UA, Referer: 'https://commons.wikimedia.org/' };
const API_HEADERS = { 'User-Agent': 'TravelMindAI/1.0 (educational project; contact@example.com)' };

const OUT_DIR = path.join(__dirname, '..', 'frontend', 'images', 'states');
const REPORT_MD = path.join(OUT_DIR, 'SOURCES.md');
const REPORT_JSON = path.join(OUT_DIR, 'sources.json');

const PUDUCHERRY_FILE = 'Beach Promenade, Pondicherry, India.jpg';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchRetry(url, headers, attempts = 6) {
  let lastErr;
  for (let i = 0; i < attempts; i++) {
    try {
      const res = await fetch(url, { headers });
      if (res.status === 429 || res.status === 403) {
        lastErr = new Error('HTTP ' + res.status);
        await sleep(2000 * (i + 1));
        continue;
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res;
    } catch (e) {
      lastErr = e;
      await sleep(2000 * (i + 1));
    }
  }
  throw lastErr || new Error('failed');
}

function commonsFilename(src) {
  if (!src) return null;
  const clean = src.split('?')[0];
  let m = clean.match(/\/commons\/thumb\/[^/]+\/[^/]+\/([^/]+)\//);
  if (m) return decodeURIComponent(m[1]);
  m = clean.match(/\/commons\/[^/]+\/[^/]+\/([^/]+)$/);
  if (m) return decodeURIComponent(m[1]);
  return null;
}

function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function jpegSize(buf) {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let o = 2;
  while (o < buf.length) {
    if (buf[o] !== 0xff) {
      o++;
      continue;
    }
    const marker = buf[o + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { h: buf.readUInt16BE(o + 5), w: buf.readUInt16BE(o + 7) };
    }
    o += 2 + buf.readUInt16BE(o + 2);
  }
  return null;
}

async function getLicense(filename) {
  const url =
    'https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&prop=imageinfo&iiprop=extmetadata%7Curl&titles=' +
    encodeURIComponent('File:' + filename);
  const data = await (await fetchRetry(url, API_HEADERS)).json();
  const pages = data.query && data.query.pages;
  const page = pages && pages[Object.keys(pages)[0]];
  const md = page && page.imageinfo && page.imageinfo[0] && page.imageinfo[0].extmetadata;
  if (!md) return {};
  return {
    license: md.LicenseShortName ? stripHtml(md.LicenseShortName.value) : '',
    artist: md.Artist ? stripHtml(md.Artist.value) : '',
    credit: md.Credit ? stripHtml(md.Credit.value) : ''
  };
}

async function main() {
  const results = JSON.parse(fs.readFileSync(REPORT_JSON, 'utf8'));

  for (const rec of results) {
    // Fill missing Commons filename from the stored source URL.
    if (!rec.commonsFile && rec.source) {
      rec.commonsFile = commonsFilename(rec.source);
      rec.commonsPage = rec.commonsFile
        ? 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(rec.commonsFile)
        : null;
    }

    // Re-fetch licence if missing.
    if (rec.ok && !rec.license && rec.commonsFile) {
      try {
        Object.assign(rec, await getLicense(rec.commonsFile));
        console.log('LIC   ' + rec.slug.padEnd(34) + rec.license);
      } catch (e) {
        console.log('LICFAIL ' + rec.slug + ' ' + e.message);
      }
      await sleep(800);
    }
  }

  // Add Puducherry from a curated Commons file (1600px thumbnail for optimisation).
  const py = results.find((r) => r.slug === 'puducherry');
  if (py && !py.ok) {
    try {
      Object.assign(py, await getLicense(PUDUCHERRY_FILE));
      py.commonsFile = PUDUCHERRY_FILE;
      py.commonsPage = 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(PUDUCHERRY_FILE);

      // Resolve the original URL, then derive a 1600px thumbnail URL.
      const infoUrl =
        'https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=url&titles=' +
        encodeURIComponent('File:' + PUDUCHERRY_FILE);
      const info = await (await fetchRetry(infoUrl, API_HEADERS)).json();
      const ip = info.query.pages[Object.keys(info.query.pages)[0]].imageinfo[0];
      const clean = ip.url.split('?')[0];
      const seg = clean.substring(clean.lastIndexOf('/') + 1);
      const src = clean.replace('/commons/', '/commons/thumb/') + '/1280px-' + seg;
      py.source = src;

      const res = await fetchRetry(src, IMG_HEADERS);
      const buf = Buffer.from(await res.arrayBuffer());
      const isJpeg = buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      fs.writeFileSync(path.join(OUT_DIR, 'puducherry.jpg'), buf);
      const sz = jpegSize(buf);
      py.bytes = buf.length;
      py.format = isJpeg ? 'jpeg' : 'other';
      py.width = sz ? sz.w : null;
      py.height = sz ? sz.h : null;
      py.file = 'puducherry.jpg';
      py.ok = isJpeg;
      py.article = 'Puducherry';
      console.log('OK    puducherry                      ' + (sz ? sz.w + 'x' + sz.h : '?') + '  [' + py.license + ']');
    } catch (e) {
      py.error = e.message;
      console.log('FAIL  puducherry ' + e.message);
    }
  }

  fs.writeFileSync(REPORT_JSON, JSON.stringify(results, null, 2));

  let md = '# State & UT photograph sources\n\n';
  md += 'All images are Wikimedia Commons photographs (Wikipedia lead image for each region; Puducherry from a curated Commons file).\n\n';
  md += '| # | Region | File | Dimensions | Licence | Source |\n|---|--------|------|------------|---------|--------|\n';
  results.forEach((r, i) => {
    md +=
      '| ' + (i + 1) + ' | ' + r.article + ' | `' + (r.file || '—') + '` | ' +
      (r.width ? r.width + '×' + r.height : '—') + ' | ' + (r.license || '—') + ' | ' +
      (r.commonsPage ? '[Commons](' + r.commonsPage + ')' : '—') + ' |\n';
  });
  fs.writeFileSync(REPORT_MD, md);

  const ok = results.filter((r) => r.ok).length;
  const licensed = results.filter((r) => r.ok && r.license).length;
  console.log('\nDone: ' + ok + '/' + results.length + ' JPEG, ' + licensed + ' with licence metadata.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});