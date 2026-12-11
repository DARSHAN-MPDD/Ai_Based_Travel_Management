const API_BASE = '/api';

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}

function formatInr(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function parseInclusions(val) {
  if (!val) return [];
  if (Array.isArray(val)) return val;
  try { const p = JSON.parse(val); return Array.isArray(p) ? p : []; } catch { return []; }
}

function el(id) { return document.getElementById(id); }
function setText(id, value) { const n = el(id); if (n) n.textContent = value; }
function getVal(id) { const n = el(id); return n ? n.value : ''; }

const pkgDetail = {
  packageId: null,
  data: null,
  breakdown: null,
  departureStates: [],
  departureCities: [],

  init() {
    const params = new URLSearchParams(window.location.search);
    this.packageId = parseInt(params.get('id'), 10);
    const err = el('pkgError');
    if (!this.packageId) {
      if (err) { err.textContent = 'No package ID provided'; err.classList.remove('d-none'); }
      const loading = el('pkgLoading'); if (loading) loading.style.display = 'none';
      return;
    }
    const travelDate = el('calcTravelDate'); if (travelDate) travelDate.min = new Date().toISOString().split('T')[0];
    const returnDate = el('calcReturnDate'); if (returnDate) returnDate.min = new Date().toISOString().split('T')[0];
    this.loadPackage();
  },

  async loadPackage() {
    try {
      const res = await fetch(`${API_BASE}/pricing/packages/${this.packageId}`);
      const result = await res.json();
      if (!result.success) throw new Error(result.message || 'Failed to load package');
      this.data = result.data;
      this.breakdown = result.data.breakdown;
      this.departureOptions = result.data.departure_options || [];
      this.images = await this.fetchPackageImages();
      const errEl = el('pkgError'); if (errEl) errEl.classList.add('d-none');
      const contentEl = el('pkgContent'); if (contentEl) contentEl.classList.remove('d-none');
      this.renderPackage();
      this.renderCalculator();
      this.updateBreakdownDisplay();
    } catch (e) {
      const loadingEl = el('pkgLoading'); if (loadingEl) loadingEl.style.display = 'none';
      const contentEl2 = el('pkgContent'); if (contentEl2) contentEl2.classList.add('d-none');
      const errorDiv = el('pkgError');
      if (errorDiv) {
      errorDiv.classList.remove('d-none');
      errorDiv.classList.add('alert', 'alert-danger');
      if (e.message && e.message.includes('not initialized')) {
        errorDiv.innerHTML = `
          <i class="fas fa-exclamation-triangle me-2"></i><strong>Pricing not initialized.</strong><br>
          ${escapeHtml(e.message)}<br>
          <button class="btn btn-sm btn-primary mt-2" onclick="pkgDetail.retryLoad()">
            <i class="fas fa-redo me-1"></i>Retry
          </button>
          <button class="btn btn-sm btn-outline-secondary mt-2 ms-2" onclick="window.location.href='admin-pricing.html'">
            <i class="fas fa-cogs me-1"></i>Admin Pricing
          </button>`;
      } else {
        errorDiv.innerHTML = `
          <i class="fas fa-exclamation-circle me-2"></i><strong>Failed to load package pricing.</strong><br>
          ${escapeHtml(e.message || 'Unknown error')}<br>
          <button class="btn btn-sm btn-primary mt-2" onclick="pkgDetail.retryLoad()">
            <i class="fas fa-redo me-1"></i>Retry
          </button>`;
      }
      }
    } finally {
      const l = el('pkgLoading'); if (l) l.style.display = 'none';
    }
  },

  async retryLoad() {
    const loading = el('pkgLoading'); if (loading) loading.style.display = 'block';
    const err = el('pkgError'); if (err) err.classList.add('d-none');
    await this.loadPackage();
  },

  async fetchPackageImages() {
    try {
      const res = await fetch(`${API_BASE}/images/package/${this.packageId}`);
      const result = await res.json();
      const imgs = (result.data && result.data.images) || result.images || [];
      return [...imgs].sort((a, b) =>
        ((b.is_cover ? 1 : 0) - (a.is_cover ? 1 : 0)) || ((a.display_order || 0) - (b.display_order || 0)));
    } catch (e) {
      return [];
    }
  },

  renderPackage() {
    const d = this.data.package;
    setText('pkgName', d.name);
    setText('pkgBreadcrumb', d.name);
    setText('pkgDestination', d.destination + (d.state ? `, ${d.state}` : ''));
    setText('pkgDuration', d.duration_days + ' days');
    setText('pkgMaxTravelers', d.max_travelers);
    setText('pkgShortDesc', d.description || '');
    setText('pkgDescription', d.description || '');
    document.title = d.name + ' - TravelMind AI';

    const catBadge = el('pkgBadgeCategory');
    if (catBadge) catBadge.textContent = d.category || 'Tour Package';
    const durBadge = el('pkgBadgeDuration');
    if (durBadge) durBadge.textContent = d.duration_days + ' Days';

    const verifyBadge = el('pkgBadgeVerify');
    if (verifyBadge) {
    if (d.pricing_verified) {
      verifyBadge.innerHTML = '<i class="fas fa-check-circle me-1"></i>Verified';
      verifyBadge.className = 'pkg-badge';
      verifyBadge.style.background = '#d4edda';
      verifyBadge.style.color = '#155724';
    } else {
      verifyBadge.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Estimate';
      verifyBadge.className = 'pkg-badge';
      verifyBadge.style.background = '#fff3cd';
      verifyBadge.style.color = '#856404';
    }
    }

    this.updatePriceDisplay(this.breakdown);

    // Gallery
    const gallery = el('pkgGallery');
    const galleryUrls = (this.images || []).map(im => im.image_path || im.image_url).filter(Boolean);
    if (d.image_url && !galleryUrls.includes(d.image_url)) galleryUrls.unshift(d.image_url);
    this.galleryUrls = galleryUrls;
    if (gallery) {
      gallery.innerHTML = galleryUrls.length
        ? `<div class="pkg-gallery-main"><img id="pkgGalleryMain" src="${escapeHtml(galleryUrls[0])}" alt="${escapeHtml(d.name)}"></div>
           <div class="pkg-gallery-thumbs">${galleryUrls.map((url, i) => `<img src="${escapeHtml(url)}" class="gallery-thumb${i === 0 ? ' selected' : ''}" alt="${escapeHtml(d.name)} image ${i + 1}" onclick="pkgDetail.selectGalleryImage(${i})">`).join('')}</div>
           <p class="pkg-gallery-counter" id="pkgGalleryCounter">Image 1 of ${galleryUrls.length}</p>`
        : '<p class="text-muted mb-0">No images available for this package.</p>';
    }

    // Highlights
    const highlights = el('pkgHighlights');
    const highItems = [];
    if (d.category) highItems.push(d.category);
    if (d.duration_days) highItems.push(d.duration_days + ' Days / ' + (d.duration_days-1) + ' Nights');
    if (d.state) highItems.push(d.state);
    if (highlights) highlights.innerHTML = highItems.map(h => `<span class="badge bg-light text-dark border me-1 mb-1">${escapeHtml(h)}</span>`).join('');

    // Itinerary
    this.renderItinerary(d.duration_days);

    // Accommodation
    this.renderAccommodation();

    // Transportation
    this.renderTransportation();

    // Inclusions/Exclusions
    const incList = el('pkgInclusions');
    if (incList) incList.innerHTML = parseInclusions(d.inclusions).map(i => `<li><i class="fas fa-check text-success me-2"></i>${escapeHtml(i)}</li>`).join('');
    const excList = el('pkgExclusions');
    if (excList) excList.innerHTML = parseInclusions(d.exclusions).map(i => `<li><i class="fas fa-times text-danger me-2"></i>${escapeHtml(i)}</li>`).join('');

    // Booking buttons
    const btnBook = el('btnBookNow');
    const btnBookBreakdown = el('btnBookFromBreakdown');
    const token = localStorage.getItem('token');
    if (!token) {
      if (btnBook) btnBook.onclick = () => { window.location.href = 'login.html'; };
      if (btnBookBreakdown) btnBookBreakdown.onclick = () => { window.location.href = 'login.html'; };
    } else {
      if (btnBook) { btnBook.disabled = false; btnBook.onclick = () => this.goToBooking(); }
      if (btnBookBreakdown) { btnBookBreakdown.disabled = false; btnBookBreakdown.onclick = () => this.goToBooking(); }
    }
  },

  selectGalleryImage(index) {
    const urls = this.galleryUrls || [];
    const main = el('pkgGalleryMain');
    if (main && urls[index]) main.src = urls[index];
    document.querySelectorAll('.gallery-thumb').forEach((img, i) => {
      img.classList.toggle('selected', i === index);
    });
    setText('pkgGalleryCounter', urls.length ? `Image ${index + 1} of ${urls.length}` : '');
  },

  renderItinerary(duration) {
    const container = el('pkgItinerary');
    const label = el('pkgItineraryLabel');
    if (label) label.innerHTML = '<i class="fas fa-exclamation-triangle me-1"></i>Suggested itinerary – subject to confirmation.';
    let html = '';
    for (let day = 1; day <= duration; day++) {
      const title = day === 1 ? 'Arrival &amp; Check-in' : (day === duration ? 'Departure' : 'Sightseeing &amp; Activities');
      html += `
        <div class="itinerary-day">
          <h6>Day ${day} – ${title}</h6>
          <p class="mb-1"><strong>Morning:</strong> ${day === 1 ? 'Arrive at destination, transfer to hotel, check-in' : 'Breakfast at hotel, proceed to sightseeing'}</p>
          <p class="mb-1"><strong>Afternoon:</strong> ${day === 1 ? 'Local orientation walk, rest at hotel' : 'Visit key attractions, lunch at local restaurant'}</p>
          <p class="mb-0"><strong>Evening:</strong> ${day === duration ? 'Check-out, transfer to departure point' : 'Dinner at hotel or local restaurant, overnight stay'}</p>
        </div>`;
    }
    if (container) container.innerHTML = html;
  },

  renderAccommodation() {
    const container = el('pkgAccommodation');
    const acc = this.data.accommodation_options || [];
    const verifySpan = el('pkgHotelVerify');
    if (!container) return;
    if (acc.length > 0) {
      const a = acc[0];
      const verified = a.is_verified ? '<span class="verify-badge verified"><i class="fas fa-check-circle"></i> Verified hotel</span>' : '<span class="verify-badge estimated"><i class="fas fa-exclamation-triangle"></i> Estimated accommodation</span>';
      if (verifySpan) verifySpan.innerHTML = verified;
      container.innerHTML = `
        <div class="row g-3">
          <div class="col-12 col-md-6">
            <p><strong>Hotel:</strong> ${escapeHtml(a.hotel_name || 'To be confirmed')}</p>
            <p><strong>Location:</strong> ${escapeHtml(a.hotel_location || '')}</p>
            <p><strong>Category:</strong> ${a.hotel_category}</p>
            <p><strong>Room Type:</strong> ${escapeHtml(a.room_type || 'Standard')}</p>
            <p><strong>Nights:</strong> ${a.nights}</p>
            <p><strong>Check-in:</strong> ${a.check_in_time || '14:00'} | <strong>Check-out:</strong> ${a.check_out_time || '11:00'}</p>
            <p><strong>Meal Plan:</strong> ${escapeHtml((a.meal_plan || '').replace('_', ' '))}</p>
          </div>
          <div class="col-12 col-md-6">
            <p><strong>Cost per night:</strong> ${formatInr(a.cost_per_night)}</p>
            <p><strong>Total accommodation:</strong> ${formatInr(a.total_cost)}</p>
            <p><strong>Status:</strong> ${a.is_verified ? 'Verified' : 'Estimated – confirmation required'}</p>
          </div>
        </div>`;
    } else {
      if (verifySpan) verifySpan.innerHTML = '<span class="verify-badge estimated"><i class="fas fa-exclamation-triangle"></i> No accommodation data</span>';
      container.innerHTML = `<p class="text-muted">Accommodation details not yet available. Estimated allowance will be applied during booking calculation.</p>`;
    }
  },

  renderTransportation() {
    const container = el('pkgTransportation');
    if (!container) return;
    const dep = this.data.departure_transport || [];
    if (dep.length > 0) {
      const items = dep.map(t => `
        <div class="mb-3 p-3 border rounded">
          <div class="d-flex justify-content-between align-items-start mb-2">
            <strong>${escapeHtml((t.transport_mode || '').charAt(0).toUpperCase() + (t.transport_mode || '').slice(1))}</strong>
            <span class="badge ${t.is_estimate ? 'bg-warning text-dark' : 'bg-success'}">${t.is_estimate ? 'Estimate' : 'Verified'}</span>
          </div>
          <p class="mb-1"><strong>Route:</strong> ${escapeHtml(t.departure_city)} → ${escapeHtml(t.destination_city)}</p>
          <p class="mb-1"><strong>One-way fare:</strong> ${formatInr(t.one_way_fare)}</p>
          <p class="mb-1"><strong>Return fare:</strong> ${formatInr(t.return_fare)}</p>
          ${t.route_distance_km ? `<p class="mb-1"><strong>Distance:</strong> ${t.route_distance_km} km</p>` : ''}
          ${t.estimated_travel_time_hours ? `<p class="mb-1"><strong>Travel time:</strong> ${t.estimated_travel_time_hours} hours</p>` : ''}
          <p class="text-muted small mb-0">Source: ${escapeHtml(t.source_name || 'Not specified')} | Last checked: ${t.last_checked || 'N/A'}</p>
        </div>
      `).join('');
      container.innerHTML = items;
    } else {
      container.innerHTML = `<p class="text-muted">No departure transport data available. Select a departure city in the calculator to see available transport options.</p>`;
    }
  },

  renderCalculator() {
    const options = this.departureOptions || [];
    const stateSel = el('calcDepartureState');
    const citySel = el('calcDepartureCity');
    const modeSel = el('calcTransportMode');
    if (!stateSel || !citySel) return;

    const MODE_LABELS = { train: 'Train', bus: 'Bus', flight: 'Flight', private_car: 'Private Car', self_drive: 'Self-Drive' };
    const distinctSorted = (arr) => [...new Set(arr)].sort();

    const refreshModes = () => {
      if (!modeSel) return;
      const city = citySel.value;
      const modes = distinctSorted(options.filter(o => !city || o.departure_city === city).map(o => o.transport_mode));
      const current = modeSel.value;
      modeSel.innerHTML = '<option value="">Any available</option>' +
        modes.map(m => `<option value="${escapeHtml(m)}">${MODE_LABELS[m] || escapeHtml(m)}</option>`).join('');
      if (current && modes.includes(current)) modeSel.value = current;
    };

    const states = distinctSorted(options.map(o => o.departure_state).filter(Boolean));
    stateSel.innerHTML = '<option value="">Select state</option>' +
      states.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('');
    stateSel.disabled = states.length === 0;
    citySel.innerHTML = '<option value="">Select city</option>';
    citySel.disabled = true;
    refreshModes();

    stateSel.onchange = () => {
      const state = stateSel.value;
      const cities = state ? distinctSorted(options.filter(o => o.departure_state === state).map(o => o.departure_city)) : [];
      citySel.innerHTML = '<option value="">Select city</option>' +
        cities.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
      citySel.disabled = !state;
      refreshModes();
      this.updatePriceFromCalculator();
    };

    citySel.onchange = () => { refreshModes(); this.updatePriceFromCalculator(); };
    if (modeSel) modeSel.onchange = () => this.updatePriceFromCalculator();

    const travelerSel = el('calcTravelers');
    if (travelerSel) travelerSel.onchange = () => this.updatePriceFromCalculator();

    const dateSel = el('calcTravelDate');
    if (dateSel) dateSel.onchange = () => this.updatePriceFromCalculator();

    const accSel = el('calcAccommodation');
    if (accSel) {
      if (this.data.accommodation_options && this.data.accommodation_options.length > 0) {
        this.data.accommodation_options.forEach(a => {
          accSel.innerHTML += `<option value="${a.id}">${escapeHtml(a.hotel_name || 'Hotel')} - ${formatInr(a.cost_per_night)}/night</option>`;
        });
      }
      accSel.onchange = () => this.updatePriceFromCalculator();
    }

    const btnUpdate = el('btnUpdatePrice');
    if (btnUpdate) btnUpdate.onclick = () => this.updatePriceFromCalculator();
  },

  updatePriceFromCalculator() {
    const params = new URLSearchParams();
    if (getVal('calcDepartureState')) params.append('departure_state', getVal('calcDepartureState'));
    if (getVal('calcDepartureCity')) params.append('departure_city', getVal('calcDepartureCity'));
    if (getVal('calcTransportMode')) params.append('transport_mode', getVal('calcTransportMode'));
    if (getVal('calcTravelers')) params.append('travelers', getVal('calcTravelers'));
    if (getVal('calcTravelDate')) params.append('travel_date', getVal('calcTravelDate'));

    const btn = el('btnUpdatePrice');
    const btnOriginal = btn ? btn.innerHTML : '';
    if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Updating...'; }
    const seq = (this._calcSeq = (this._calcSeq || 0) + 1);

    fetch(`${API_BASE}/pricing/packages/${this.packageId}?${params.toString()}`)
      .then(r => r.json())
      .then(result => {
        if (seq !== this._calcSeq) return;
        if (result.success) {
          this.breakdown = result.data.breakdown;
          if (result.data.departure_options) this.departureOptions = result.data.departure_options;
          this.updateBreakdownDisplay();
          this.updatePriceDisplay(result.data.breakdown);
        }
      })
      .catch(e => console.error('Calculator update failed:', e))
      .finally(() => { if (btn) { btn.disabled = false; btn.innerHTML = btnOriginal; } });
  },

  updateBreakdownDisplay() {
    const b = this.breakdown;
    if (!b) return;

    const rows = [
      { label: 'Accommodation', val: b.accommodation_per_person },
      { label: 'Food', val: b.food_per_person },
      { label: 'Local Transport', val: b.local_transport_per_person },
      { label: 'Sightseeing &amp; Activities', val: b.sightseeing_per_person },
      { label: 'Other Expenses', val: b.other_expenses_per_person },
      { label: 'Departure Travel', val: b.departure_travel_per_person },
      { label: 'Return Travel', val: b.return_travel_per_person },
      { label: 'Applicable Taxes', val: b.taxes_per_person }
    ];

    const tbody = el('pkgBreakdownTable');
    if (tbody) tbody.innerHTML = rows.map(r => `
      <tr>
        <td>${r.label}</td>
        <td class="amount-col">${formatInr(r.val)}</td>
      </tr>
    `).join('');

    setText('pkgSubtotal', formatInr(b.subtotal_per_person));
    setText('pkgTaxes', formatInr(b.taxes_per_person));
    setText('pkgTravelTotal', formatInr(b.departure_travel_per_person + b.return_travel_per_person));
    setText('pkgTotalPerPerson', formatInr(b.total_per_person));
    setText('pkgTravellerCountDisplay', b.traveler_count);
    setText('pkgTotalBooking', formatInr(b.total_booking));

    setText('summaryPackage', this.data.package.name);
    setText('summaryDestination', this.data.package.destination + (this.data.package.state ? ', ' + this.data.package.state : ''));
    setText('summaryTravelers', b.traveler_count);
    setText('summaryDate', getVal('calcTravelDate') || '-');
    setText('summaryDeparture', getVal('calcDepartureCity') || '-');
    setText('summaryTransport', getVal('calcTransportMode') || '-');
    setText('summaryTotal', formatInr(b.total_booking));
  },

  updatePriceDisplay(b) {
    const disp = document.getElementById('pkgPriceDisplay');
    const per = document.getElementById('pkgPricePerPerson');
    if (disp && per) {
      disp.textContent = formatInr(b.total_per_person);
      per.textContent = '/ person';
    }
  },

  goToBooking() {
    const b = this.breakdown;
    const params = new URLSearchParams();
    params.append('package_id', this.packageId);
    params.append('travel_date', getVal('calcTravelDate') || new Date().toISOString().split('T')[0]);
    params.append('travelers', getVal('calcTravelers'));
    if (getVal('calcDepartureCity')) params.append('departure_city', getVal('calcDepartureCity'));
    if (getVal('calcDepartureState')) params.append('departure_state', getVal('calcDepartureState'));
    if (getVal('calcTransportMode')) params.append('transport_mode', getVal('calcTransportMode'));
    if (getVal('calcReturnDate')) params.append('return_date', getVal('calcReturnDate'));

    window.location.href = 'booking.html?' + params.toString();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  pkgDetail.init();
});
