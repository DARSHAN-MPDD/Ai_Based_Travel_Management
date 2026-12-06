const FEATURED_STATES = ['karnataka','kerala','goa','rajasthan','himachal-pradesh','uttarakhand','tamil-nadu','maharashtra','meghalaya','sikkim','jammu-kashmir','andaman-nicobar'];
const TOP_DESTS = ['coorg','hampi','mysuru','alleppey','munnar','goa','jaipur','udaipur','manali','ooty','varanasi','shillong'];

function cleanText(t){ if(!t) return ''; return String(t).replace(/&#x20;/g,' ').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim(); }

async function loadStates() {
  try {
    const res = await fetch(`${API_BASE}/states`);
    const json = await res.json();
    const states = json.data || [];
    document.getElementById('statStates').textContent = states.length || 36;
    const grid = document.getElementById('statesGrid');
    const featured = states.filter(s => FEATURED_STATES.includes(s.slug));
    const list = featured.length ? featured : states.slice(0,12);
    const seen = new Set();
    grid.innerHTML = list.filter(s=>{if(seen.has(s.id))return false;seen.add(s.id);return true;}).map(s => `
      <div class="col-md-4 col-lg-3">
        <div class="card state-card h-100">
          <img src="/images/states/${s.slug}.jpg" class="card-img-top" alt="${cleanText(s.name)}" onerror="this.src='/images/1.1.jpg'">
          <div class="card-body">
            <h5>${cleanText(s.name)}</h5>
            <p class="small text-muted">${cleanText(s.capital || '')}</p>
            <p>${cleanText(s.description||'').slice(0,90)}</p>
            <a href="state.html?slug=${s.slug}" class="btn btn-sm btn-outline-primary">Explore</a>
          </div>
        </div>
      </div>`).join('');
  } catch(e){ console.error(e); }
}

async function loadDestinations() {
  try {
    let all=[];
    for (let p=1;p<=4;p++){
      const res = await fetch(`${API_BASE}/destinations?limit=50&page=${p}`);
      const json = await res.json();
      const d = json.data||[];
      all = all.concat(d);
      if (d.length<50) break;
    }
    document.getElementById('statDest').textContent = all.length || 192;
    const grid = document.getElementById('destGrid');
    if (!grid) return;
    const featured = all.filter(d => TOP_DESTS.includes(cleanText(d.name).toLowerCase()));
    const list = featured.length ? featured : all.slice(0,12);
    const seen = new Set();
    grid.innerHTML = list.filter(d=>{if(seen.has(d.id))return false;seen.add(d.id);return true;}).map(d => `
      <div class="col-md-4 col-lg-3">
        <div class="card dest-card h-100">
          <img src="${d.cover_image || '/images/1.1.jpg'}" class="card-img-top" alt="${cleanText(d.name)}" onerror="this.src='/images/1.1.jpg'">
          <div class="card-body">
            <h5>${cleanText(d.name)}</h5>
            <p class="small text-muted">${cleanText(d.state_name || d.location || '')}</p>
            <p>${cleanText(d.short_description||d.description||'').slice(0,80)}</p>
            <a href="destination.html?id=${d.id}" class="btn btn-sm btn-outline-primary">Explore Details</a>
          </div>
        </div>
      </div>`).join('');
  } catch(e){ console.error(e); }
}

async function loadPackages() {
  try {
    const res = await fetch(`${API_BASE}/packages?limit=8`);
    const json = await res.json();
    const pkgs = json.data || [];
    document.getElementById('statPkg').textContent = (json.total||pkgs.length) || 180;
    const grid = document.getElementById('pkgGrid');
    const seen = new Set();
    grid.innerHTML = pkgs.filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true;}).map(p => `
      <div class="col-md-4 col-lg-3">
        <div class="card pkg-card h-100">
          <img src="${p.image_url || p.cover_image || '/images/1.1.jpg'}" class="card-img-top" alt="${cleanText(p.name)}" onerror="this.src='/images/1.1.jpg'">
          <div class="card-body">
            <h5>${cleanText(p.name)}</h5>
            <p class="small text-muted">${cleanText(p.destination_name || '')} ${p.state_name?'- '+cleanText(p.state_name):''}</p>
            <p>${cleanText(p.description||'').slice(0,80)}</p>
            <p><strong>${p.price_per_person ? '₹'+p.price_per_person : 'Price on Request'}</strong> · ${p.duration_days||''} days</p>
            <a href="packages.html?id=${p.id}" class="btn btn-sm btn-outline-primary">View Details</a>
            <a href="booking.html?package=${p.id}" class="btn btn-sm btn-primary">Book Now</a>
          </div>
        </div>
      </div>`).join('');
  } catch(e){ console.error(e); }
}

loadStates(); loadDestinations(); loadPackages();
