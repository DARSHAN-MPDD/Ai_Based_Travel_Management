/* Home page: exactly 18 states/UTs — all southern states first, then the
 * remaining top states/UTs. Cards use the same per-state image as the
 * Destinations page (destinations.html) and the State page (state.html):
 * /images/states/<slug>.jpg, falling back to that state's own cover_image —
 * never a shared/common image for every card. */

const SOUTHERN_STATES = [
  'kerala',
  'karnataka',
  'tamil-nadu',
  'andhra-pradesh',
  'telangana',
  'goa',
  'puducherry'
];

const TOP_STATES = [
  'rajasthan',
  'himachal-pradesh',
  'jammu-kashmir',
  'maharashtra',
  'uttarakhand',
  'meghalaya',
  'sikkim',
  'andaman-nicobar',
  'uttar-pradesh',
  'ladakh',
  'gujarat'
];

const FEATURED_STATES = SOUTHERN_STATES.concat(TOP_STATES);
const HOME_STATE_LIMIT = 18;

/* Home packages: exactly 21 places — 2 from each southern state/UT first
 * (14), then 1 top place from each of 7 other top states/UTs (7). */
const FEATURED_PACKAGES = [
  { state: 'kerala', dest: 'alleppey', label: 'Alleppey' },
  { state: 'kerala', dest: 'munnar', label: 'Munnar' },
  { state: 'karnataka', dest: 'coorg', label: 'Coorg' },
  { state: 'karnataka', dest: 'mysuru', label: 'Mysuru' },
  { state: 'tamil-nadu', dest: 'ooty', label: 'Ooty' },
  { state: 'tamil-nadu', dest: 'madurai', label: 'Madurai' },
  { state: 'andhra-pradesh', dest: 'tirupati', label: 'Tirupati' },
  { state: 'andhra-pradesh', dest: 'visakhapatnam', label: 'Visakhapatnam' },
  { state: 'telangana', dest: 'hyderabad', label: 'Hyderabad' },
  { state: 'telangana', dest: 'warangal', label: 'Warangal' },
  { state: 'goa', dest: 'baga-beach', label: 'Baga Beach' },
  { state: 'goa', dest: 'panaji', label: 'Panaji' },
  { state: 'puducherry', dest: 'puducherry', label: 'Puducherry' },
  { state: 'puducherry', dest: 'auroville', label: 'Auroville' },
  { state: 'rajasthan', dest: 'jaipur', label: 'Jaipur' },
  { state: 'himachal-pradesh', dest: 'manali', label: 'Manali' },
  { state: 'jammu-kashmir', dest: 'srinagar', label: 'Srinagar' },
  { state: 'maharashtra', dest: 'mumbai', label: 'Mumbai' },
  { state: 'uttarakhand', dest: 'rishikesh', label: 'Rishikesh' },
  { state: 'meghalaya', dest: 'shillong', label: 'Shillong' },
  { state: 'uttar-pradesh', dest: 'agra', label: 'Agra' }
];
const HOME_PACKAGE_LIMIT = 21;
const SOUTHERN_PACKAGE_COUNT = 14;

const STATE_LABEL_BY_SLUG = {
  'kerala': 'Kerala', 'karnataka': 'Karnataka', 'tamil-nadu': 'Tamil Nadu',
  'andhra-pradesh': 'Andhra Pradesh', 'telangana': 'Telangana', 'goa': 'Goa',
  'puducherry': 'Puducherry', 'rajasthan': 'Rajasthan', 'himachal-pradesh': 'Himachal Pradesh',
  'jammu-kashmir': 'Jammu and Kashmir', 'maharashtra': 'Maharashtra', 'uttarakhand': 'Uttarakhand',
  'meghalaya': 'Meghalaya', 'sikkim': 'Sikkim', 'andaman-nicobar': 'Andaman and Nicobar Islands',
  'uttar-pradesh': 'Uttar Pradesh', 'ladakh': 'Ladakh', 'gujarat': 'Gujarat'
};
const STATE_SLUG_BY_NAME = {};
Object.keys(STATE_LABEL_BY_SLUG).forEach(function (slug) {
  STATE_SLUG_BY_NAME[STATE_LABEL_BY_SLUG[slug].toLowerCase().replace(/[^a-z0-9]/g, '')] = slug;
});

function cleanText(t) {
  if (!t) return '';
  return String(t).replace(/&#x20;/g, ' ').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, function (s) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s];
  });
}

function stateImage(slug) {
  return '/images/states/' + slug + '.jpg';
}

function isSouthern(slug) {
  return SOUTHERN_STATES.indexOf(slug) !== -1;
}

function stateTypeLabel(s) {
  return (s.type || '').toLowerCase() === 'union territory' ? 'Union Territory' : 'State';
}

function renderStateCard(s) {
  const slug = s.slug || '';
  const name = cleanText(s.name);
  const primary = stateImage(slug);
  const fallback = cleanText(s.cover_image || '');
  const fallbackSrc = fallback && fallback !== primary ? fallback : '/images/1.1.jpg';
  const desc = cleanText(s.description || '');
  const descText = desc.length > 110 ? desc.slice(0, 110).trim() + '…' : desc;
  const southern = isSouthern(slug);

  return `
      <a class="tm-destination-card home-state-card${southern ? ' home-state-card--south' : ''}" href="state/${escapeHtml(slug)}" aria-label="Explore ${escapeHtml(name)}">
        <div class="tm-card-media home-state-card__media">
          <img src="${escapeHtml(primary)}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(fallbackSrc)}';">
          <span class="tm-card-badge home-state-card__badge">${escapeHtml(stateTypeLabel(s))}</span>
          ${southern ? '<span class="home-state-card__region"><i class="fas fa-sun me-1"></i>South India</span>' : ''}
          <span class="home-state-card__overlay" aria-hidden="true"></span>
        </div>
        <div class="tm-card-body home-state-card__body">
          ${s.capital ? `<div class="tm-card-meta home-state-card__capital"><span><i class="fas fa-landmark me-1"></i>${escapeHtml(cleanText(s.capital))}</span></div>` : ''}
          <h5 class="tm-card-title">${escapeHtml(name)}</h5>
          <p class="tm-card-description">${escapeHtml(descText)}</p>
          <span class="home-state-card__cta">Explore <i class="fas fa-arrow-right"></i></span>
        </div>
      </a>`;
}

function renderStateSkeletons(grid) {
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 6 }, function () {
    return '<div class="home-state-card home-state-card--skeleton" aria-hidden="true"><div class="home-state-card__skeleton-media"></div><div class="home-state-card__skeleton-body"><span></span><span></span><span></span></div></div>';
  }).join('');
}

async function loadStates() {
  const grid = document.getElementById('statesGrid');
  renderStateSkeletons(grid);
  try {
    const res = await fetch(`${API_BASE}/states`);
    const json = await res.json();
    const states = json.data || [];
    const statEl = document.getElementById('statStates');
    if (statEl) statEl.textContent = states.length || 36;
    if (!grid) return;

    const order = {};
    FEATURED_STATES.forEach(function (slug, i) { order[slug] = i; });

    const seen = new Set();
    const featured = states
      .filter(function (s) { return s.slug && order[s.slug] !== undefined; })
      .sort(function (a, b) { return order[a.slug] - order[b.slug]; })
      .filter(function (s) {
        if (seen.has(s.slug)) return false;
        seen.add(s.slug);
        return true;
      });

    // If the API is missing any featured slug, fill up to 18 from the
    // remaining states (in API order) so the home grid is always 18 cards.
    const list = featured.slice(0, HOME_STATE_LIMIT);
    if (list.length < HOME_STATE_LIMIT) {
      states.forEach(function (s) {
        if (list.length >= HOME_STATE_LIMIT) return;
        if (!s.slug || seen.has(s.slug)) return;
        seen.add(s.slug);
        list.push(s);
      });
    }

    grid.innerHTML = list.map(renderStateCard).join('');
  } catch (e) {
    console.error(e);
    if (grid) {
      grid.innerHTML = '<p class="home-states-grid__empty">States could not be loaded right now. Please try again later.</p>';
    }
  }
}

async function loadDestinationCount() {
  try {
    const res = await fetch(`${API_BASE}/destinations?limit=1&page=1`);
    const json = await res.json();
    const total = (json.pagination && json.pagination.total) || json.total || (json.data || []).length;
    const statEl = document.getElementById('statDest');
    if (statEl && total) statEl.textContent = total;
  } catch (e) {
    console.error(e);
  }
}

function normalizeKey(v) {
  return cleanText(v).toLowerCase().replace(/[^a-z0-9]/g, '');
}

function packageStateSlug(p) {
  if (p.state_slug) return String(p.state_slug).toLowerCase();
  const byName = STATE_SLUG_BY_NAME[normalizeKey(p.state_name || p.state || '')];
  return byName || normalizeKey(p.state_name || p.state || '');
}

function packageDestKey(p) {
  return normalizeKey(p.destination_slug || p.destination_name || '');
}

function findFeaturedPackage(slot, pkgs, usedIds) {
  const slotDest = normalizeKey(slot.dest);
  let best = null;
  let bestScore = 99;
  let bestNameRank = 99;
  pkgs.forEach(function (p) {
    if (!p || usedIds.has(p.id)) return;
    const destKey = packageDestKey(p);
    const nameKey = normalizeKey(p.destination_name || p.name || '');
    const stateKey = packageStateSlug(p);
    let score = -1;
    if (destKey === slotDest && stateKey === slot.state) score = 0;
    else if (destKey === slotDest && !stateKey) score = 1;
    else if (stateKey === slot.state && (nameKey === slotDest || nameKey.indexOf(slotDest) === 0 || slotDest.indexOf(nameKey) === 0)) score = 2;
    else if (destKey === slotDest) score = 3;
    if (score === -1) return;
    // Tie-break duplicate packages for one place: prefer "<Place> Tour Package".
    const pkgNameKey = normalizeKey(p.name || '');
    const nameRank = (pkgNameKey === slotDest + 'tourpackage' || pkgNameKey === normalizeKey(slot.label) + 'tourpackage') ? 0 : 1;
    if (score < bestScore || (score === bestScore && nameRank < bestNameRank)) {
      best = p;
      bestScore = score;
      bestNameRank = nameRank;
    }
  });
  return best;
}

function selectFeaturedPackages(pkgs) {
  const selected = [];
  const usedIds = new Set();
  const usedDests = new Set();
  FEATURED_PACKAGES.forEach(function (slot) {
    const p = findFeaturedPackage(slot, pkgs, usedIds);
    if (p) {
      selected.push(p);
      usedIds.add(p.id);
      usedDests.add(packageStateSlug(p) + '/' + packageDestKey(p));
    }
  });

  // Fallback only if the API is missing a curated place: top up southern
  // states to 2 places each, then one place per remaining state, then any.
  if (selected.length < HOME_PACKAGE_LIMIT) {
    const counts = {};
    selected.forEach(function (p) {
      const s = packageStateSlug(p);
      counts[s] = (counts[s] || 0) + 1;
    });
    const passes = [
      function (p) { return isSouthern(packageStateSlug(p)) && (counts[packageStateSlug(p)] || 0) < 2; },
      function (p) { return !counts[packageStateSlug(p)]; },
      function () { return true; }
    ];
    passes.forEach(function (test) {
      pkgs.forEach(function (p) {
        if (selected.length >= HOME_PACKAGE_LIMIT) return;
        if (!p || usedIds.has(p.id)) return;
        const dkey = packageStateSlug(p) + '/' + packageDestKey(p);
        if (usedDests.has(dkey) || !test(p)) return;
        selected.push(p);
        usedIds.add(p.id);
        usedDests.add(dkey);
        const s = packageStateSlug(p);
        counts[s] = (counts[s] || 0) + 1;
      });
    });
  }
  return selected.slice(0, HOME_PACKAGE_LIMIT);
}

async function fetchAllPackages() {
  const first = await (await fetch(`${API_BASE}/packages?limit=50&page=1&sort=name`)).json();
  let all = (first.data || []).slice();
  let total = (first.pagination && first.pagination.total) || first.total || all.length;
  const totalPages = Math.min((first.pagination && first.pagination.totalPages) || 1, 12);
  if (totalPages > 1) {
    const rest = await Promise.all(
      Array.from({ length: totalPages - 1 }, function (_, i) {
        return fetch(`${API_BASE}/packages?limit=50&page=${i + 2}&sort=name`)
          .then(function (r) { return r.json(); })
          .catch(function () { return { data: [] }; });
      })
    );
    rest.forEach(function (j) { all = all.concat(j.data || []); });
  }
  const seen = new Set();
  const pkgs = all.filter(function (p) {
    if (!p || seen.has(p.id)) return false;
    seen.add(p.id);
    return true;
  });
  return { pkgs: pkgs, total: total || pkgs.length };
}

/* Same cover image the Packages page shows for a package, when available. */
async function fetchPackageCoverImage(pkg) {
  try {
    const res = await fetch(`${API_BASE}/images/package/${pkg.id}`);
    const j = await res.json();
    const images = ((j.data && j.data.images) || []).slice().sort(function (a, b) {
      if (a.is_cover && !b.is_cover) return -1;
      if (!a.is_cover && b.is_cover) return 1;
      return (a.display_order || 0) - (b.display_order || 0);
    });
    return images.length ? (images[0].image_url || '') : '';
  } catch (e) {
    return '';
  }
}

function packageImageInfo(p, coverImage) {
  let mapped = '';
  if (typeof DestinationImages !== 'undefined' && DestinationImages.imageNumber && DestinationImages.imageNumber(p.destination_name || '')) {
    mapped = DestinationImages.getPrimaryImage(p.destination_name || '');
  }
  const stateSlug = packageStateSlug(p);
  const candidates = [
    cleanText(coverImage || ''),
    cleanText(p.destination_image || ''),
    cleanText(p.image_url || p.cover_image || ''),
    mapped,
    stateSlug && STATE_LABEL_BY_SLUG[stateSlug] ? stateImage(stateSlug) : '',
    '/images/1.1.jpg'
  ].filter(function (u, i, arr) { return u && arr.indexOf(u) === i; });
  return { primary: candidates[0] || '/images/1.1.jpg', fallback: candidates[1] || '/images/1.1.jpg' };
}

function renderPackageCard(p, coverImage) {
  const name = cleanText(p.name);
  const stateSlug = packageStateSlug(p);
  const southern = isSouthern(stateSlug);
  const stateLabel = cleanText(p.state_name || '') || STATE_LABEL_BY_SLUG[stateSlug] || '';
  const category = cleanText(p.destination_category || p.category || 'Package');
  const destName = cleanText(p.destination_name || '');
  const desc = cleanText(p.description || '');
  const descText = desc.length > 110 ? desc.slice(0, 110).trim() + '…' : desc;
  const img = packageImageInfo(p, coverImage);

  return `
      <article class="tm-package-card home-package-card${southern ? ' home-package-card--south' : ''}">
        <div class="tm-card-media home-package-card__media">
          <img src="${escapeHtml(img.primary)}" alt="${escapeHtml(name)}" loading="lazy" onerror="this.onerror=null;this.src='${escapeHtml(img.fallback)}';">
          <span class="tm-card-badge home-package-card__badge">${escapeHtml(category)}</span>
          <span class="home-package-card__region${southern ? '' : ' home-package-card__region--top'}"><i class="fas ${southern ? 'fa-sun me-1' : 'fa-star me-1'}"></i>${southern ? 'South India' : 'Top Pick'}</span>
          <span class="home-package-card__overlay" aria-hidden="true"></span>
        </div>
        <div class="tm-card-body home-package-card__body">
          ${stateLabel ? `<div class="home-package-card__state"><i class="fas fa-map-marker-alt me-1"></i>${escapeHtml(stateLabel)}</div>` : ''}
          <h5 class="tm-card-title">${escapeHtml(name)}</h5>
          <div class="tm-card-meta home-package-card__meta">
            ${destName ? `<span><i class="fas fa-location-dot me-1"></i>${escapeHtml(destName)}</span>` : ''}
            ${p.duration_days ? `<span><i class="fas fa-clock me-1"></i>${escapeHtml(String(p.duration_days))} days</span>` : ''}
          </div>
          <p class="tm-card-description">${escapeHtml(descText)}</p>
          <div class="home-package-card__footer">
            <a href="package-detail.html?id=${escapeHtml(String(p.id || ''))}" class="home-package-card__btn"><i class="fas fa-calendar-check me-2"></i>View Details<i class="fas fa-arrow-right ms-2 home-package-card__btn-arrow"></i></a>
          </div>
        </div>
      </article>`;
}

function renderPackageSkeletons(grid) {
  if (!grid) return;
  grid.innerHTML = Array.from({ length: 6 }, function () {
    return '<div class="tm-package-card home-package-card home-package-card--skeleton" aria-hidden="true"><div class="home-state-card__skeleton-media"></div><div class="home-state-card__skeleton-body"><span></span><span></span><span></span></div></div>';
  }).join('');
}

async function loadPackages() {
  const grid = document.getElementById('pkgGrid');
  renderPackageSkeletons(grid);
  try {
    const result = await fetchAllPackages();
    const statEl = document.getElementById('statPkg');
    if (statEl) statEl.textContent = result.total || result.pkgs.length || 180;
    if (!grid) return;
    const selected = selectFeaturedPackages(result.pkgs);
    const covers = await Promise.all(selected.map(function (p) { return fetchPackageCoverImage(p); }));
    grid.innerHTML = selected.length
      ? selected.map(function (p, i) { return renderPackageCard(p, covers[i]); }).join('')
      : '<p class="home-states-grid__empty">Packages could not be loaded right now. Please try again later.</p>';
  } catch (e) {
    console.error(e);
    if (grid) grid.innerHTML = '<p class="home-states-grid__empty">Packages could not be loaded right now. Please try again later.</p>';
  }
}

loadStates();
loadDestinationCount();
loadPackages();
