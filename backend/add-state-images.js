/**
 * One-off utility: download a unique, relevant, Commons-licensed lead photograph
 * for each of the 36 Indian states + union territories into
 * frontend/images/states/<slug>.jpg
 *
 * Resumable: valid existing JPEGs are kept; only missing/failed ones are retried
 * with exponential backoff. Licence metadata -> SOURCES.md / sources.json.
 *
 * Run: node backend/add-state-images.js
 */
const fs = require('fs');
const path = require('path');

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const HEADERS = { 'User-Agent': UA, Referer: 'https://commons.wikimedia.org/' };
const BOT_UA = 'TravelMindAI/1.0 (educational travel project; contact@example.com)';
const API_HEADERS = { 'User-Agent': BOT_UA };
const OUT_DIR = path.join(__dirname, '..', 'frontend', 'images', 'states');
const REPORT_MD = path.join(OUT_DIR, 'SOURCES.md');
const REPORT_JSON = path.join(OUT_DIR, 'sources.json');

const REGIONS = [
  { slug: 'andhra-pradesh', title: 'Andhra Pradesh' },
  { slug: 'arunachal-pradesh', title: 'Arunachal Pradesh' },
  { slug: 'assam', title: 'Assam' },
  { slug: 'bihar', title: 'Bihar' },
  { slug: 'chhattisgarh', title: 'Chhattisgarh' },
  { slug: 'goa', title: 'Goa' },
  { slug: 'gujarat', title: 'Gujarat' },
  { slug: 'haryana', title: 'Haryana' },
  { slug: 'himachal-pradesh', title: 'Himachal Pradesh' },
  { slug: 'jharkhand', title: 'Jharkhand' },
  { slug: 'karnataka', title: 'Karnataka' },
  { slug: 'kerala', title: 'Kerala' },
  { slug: 'madhya-pradesh', title: 'Madhya Pradesh' },
  { slug: 'maharashtra', title: 'Maharashtra' },
  { slug: 'manipur', title: 'Manipur' },
  { slug: 'meghalaya', title: 'Meghalaya' },
  { slug: 'mizoram', title: 'Mizoram' },
  { slug: 'nagaland', title: 'Nagaland' },
  { slug: 'odisha', title: 'Odisha' },
  { slug: 'punjab', title: 'Punjab, India' },
  { slug: 'rajasthan', title: 'Rajasthan' },
  { slug: 'sikkim', title: 'Sikkim' },
  { slug: 'tamil-nadu', title: 'Tamil Nadu' },
  { slug: 'telangana', title: 'Telangana' },
  { slug: 'tripura', title: 'Tripura' },
  { slug: 'uttar-pradesh', title: 'Uttar Pradesh' },
  { slug: 'uttarakhand', title: 'Uttarakhand' },
  { slug: 'west-bengal', title: 'West Bengal' },
  { slug: 'andaman-nicobar', title: 'Andaman and Nicobar Islands' },
  { slug: 'chandigarh', title: 'Chandigarh' },
  { slug: 'dadra-nagar-haveli-daman-diu', title: 'Dadra and Nagar Haveli and Daman and Diu' },
  { slug: 'delhi', title: 'Delhi' },
  { slug: 'jammu-kashmir', title: 'Jammu and Kashmir (union territory)' },
  { slug: 'ladakh', title: 'Ladakh' },
  { slug: 'lakshadweep', title: 'Lakshadweep' },
  { slug: 'puducherry', title: 'Puducherry city' }
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function fetchWithRetry(url, headers, attempts = 6) {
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

async function getJSON(url) {
  const res = await fetchWithRetry(url, API_HEADERS);
  return res.json();
}

function commonsFilenameFromSource(src) {
  const m = src.match(/\/commons\/thumb\/[^/]+\/[^/]+\/([^/]+)\//);
  return m ? decodeURIComponent(m[1]) : null;
}

function stripHtml(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isValidJpeg(p) {
  try {
    const b = fs.readFileSync(p);
    return b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  } catch {
    return false;
  }
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Resume from prior report
  let prior = {};
  if (fs.existsSync(REPORT_JSON)) {
    try {
      for (const r of JSON.parse(fs.readFileSync(REPORT_JSON, 'utf8'))) prior[r.slug] = r;
    } catch {}
  }

  const results = [];

  for (const region of REGIONS) {
    const outPath = path.join(OUT_DIR, region.slug + '.jpg');

    // Keep already-valid downloads (and their metadata) as-is.
    if (isValidJpeg(outPath) && prior[region.slug] && prior[region.slug].ok && prior[region.slug].license) {
      results.push(prior[region.slug]);
      console.log('SKIP  ' + region.slug.padEnd(34) + 'already valid');
      continue;
    }

    const rec = { slug: region.slug, article: region.title, ok: false };
    try {
      const api =
        'https://en.wikipedia.org/w/api.php?action=query&prop=pageimages&format=json&pithumbsize=1600&redirects=1&titles=' +
        encodeURIComponent(region.title);
      const data = await getJSON(api);
      const pages = data.query && data.query.pages;
      const page = pages && pages[Object.keys(pages)[0]];
      const thumb = page && page.thumbnail;
      if (!thumb || !thumb.source) throw new Error('no lead image');

      rec.source = thumb.source;
      rec.width = thumb.width;
      rec.height = thumb.height;

      const filename = commonsFilenameFromSource(thumb.source);
      rec.commonsFile = filename;
      rec.commonsPage = filename
        ? 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(filename)
        : null;

      if (filename) {
        try {
          const cApi =
            'https://commons.wikimedia.org/w/api.php?action=query&format=json&redirects=1&prop=imageinfo&iiprop=extmetadata%7Curl&titles=' +
            encodeURIComponent('File:' + filename);
          const cData = await getJSON(cApi);
          const cPages = cData.query && cData.query.pages;
          const cPage = cPages && cPages[Object.keys(cPages)[0]];
          const md = cPage && cPage.imageinfo && cPage.imageinfo[0] && cPage.imageinfo[0].extmetadata;
          if (md) {
            rec.license = md.LicenseShortName ? stripHtml(md.LicenseShortName.value) : '';
            rec.artist = md.Artist ? stripHtml(md.Artist.value) : '';
            rec.credit = md.Credit ? stripHtml(md.Credit.value) : '';
          }
        } catch (e) {
          rec.licenseNote = 'license lookup failed: ' + e.message;
        }
      }

      const imgRes = await fetchWithRetry(thumb.source, HEADERS);
      const buf = Buffer.from(await imgRes.arrayBuffer());
      const isJpeg = buf.length > 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
      rec.bytes = buf.length;
      rec.format = isJpeg ? 'jpeg' : 'other(' + buf.slice(0, 4).toString('hex') + ')';
      fs.writeFileSync(outPath, buf);
      rec.file = region.slug + '.jpg';
      rec.ok = isJpeg;
      if (!isJpeg) rec.note = 'downloaded content is not JPEG (may be a map/emblem)';
    } catch (e) {
      rec.error = e.message;
    }
    results.push(rec);
    console.log(
      (rec.ok ? 'OK  ' : 'FAIL') +
        '  ' +
        region.slug.padEnd(34) +
        (rec.ok
          ? rec.format + ' ' + rec.width + 'x' + rec.height + '  [' + (rec.license || '?') + ']'
          : '  ' + (rec.error || rec.note || ''))
    );
    await sleep(1000);
  }

  fs.writeFileSync(REPORT_JSON, JSON.stringify(results, null, 2));

  let md = '# State & UT photograph sources\n\n';
  md += 'All images are the Wikipedia lead photograph for each region, sourced from Wikimedia Commons.\n\n';
  md += '| # | Region | File | Dimensions | Licence | Source |\n|---|--------|------|------------|---------|--------|\n';
  results.forEach((r, i) => {
    md +=
      '| ' + (i + 1) + ' | ' + r.article + ' | `' + (r.file || '—') + '` | ' +
      (r.width ? r.width + '×' + r.height : '—') + ' | ' + (r.license || '—') + ' | ' +
      (r.commonsPage ? '[Commons](' + r.commonsPage + ')' : '—') + ' |\n';
  });
  fs.writeFileSync(REPORT_MD, md);

  const ok = results.filter((r) => r.ok).length;
  console.log('\nDone: ' + ok + '/' + results.length + ' downloaded as JPEG.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});