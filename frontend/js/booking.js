document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;

  const user = Auth.getCurrentUser();
  if (user) {
    const el = document.getElementById('tmUserName');
    if (el) el.textContent = user.name || 'User';
  }

  document.getElementById('tmLogoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });

  const tmUserBtn = document.getElementById('tmUserBtn');
  const tmUserDropdown = document.getElementById('tmUserDropdown');
  if (tmUserBtn && tmUserDropdown) {
    tmUserBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      tmUserDropdown.classList.toggle('show');
    });
    document.addEventListener('click', () => {
      tmUserDropdown.classList.remove('show');
    });
  }

  const navToggle = document.getElementById('tmNavToggle');
  const navLinks = document.getElementById('tmNavLinks');
  if (navToggle && navLinks) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('tm-nav-links-open');
    });
    navLinks.querySelectorAll('.tm-nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('tm-nav-links-open');
      });
    });
  }

  document.getElementById('travel_date').min = new Date().toISOString().split('T')[0];
  document.getElementById('return_date').min = new Date().toISOString().split('T')[0];

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('travel_date').value = today;

  // Parse URL params
  const urlParams = new URLSearchParams(window.location.search);
  const presetPackageId = urlParams.get('package_id');
  const presetDepartureCity = urlParams.get('departure_city');
  const presetDepartureState = urlParams.get('departure_state');
  const presetTransportMode = urlParams.get('transport_mode');
  const presetTravelers = urlParams.get('travelers');
  const presetTravelDate = urlParams.get('travel_date');
  const presetReturnDate = urlParams.get('return_date');

  if (presetTravelDate) document.getElementById('travel_date').value = presetTravelDate;
  if (presetReturnDate) document.getElementById('return_date').value = presetReturnDate;
  if (presetTravelers) document.getElementById('travelers').value = presetTravelers;

  await loadPackages(presetPackageId);
  setupFormHandlers(presetDepartureCity, presetDepartureState, presetTransportMode);

  const stepActions = {};
  const stepEls = {};
  document.querySelectorAll('.tm-form-step').forEach(s => { stepEls[s.dataset.step] = s; stepActions[s.dataset.step] = s.querySelector('.tm-form-actions'); });
  const actionsBar = document.getElementById('stepActionsBar');
  const submitBtnEl = document.getElementById('submitBtn');
  if (submitBtnEl) submitBtnEl.setAttribute('form', 'bookForm');
  const showStep = (step) => {
    document.querySelectorAll('.tm-form-step').forEach(s => s.classList.toggle('active', s.dataset.step === String(step)));
    document.querySelectorAll('.tm-step-item').forEach(s => {
      s.classList.toggle('active', s.dataset.step === String(step));
      s.classList.toggle('completed', parseInt(s.dataset.step, 10) < step);
    });
    if (actionsBar) {
      Object.keys(stepActions).forEach(k => {
        const act = stepActions[k];
        if (act && act.parentNode === actionsBar && stepEls[k]) stepEls[k].appendChild(act);
      });
      if (stepActions[step]) actionsBar.appendChild(stepActions[step]);
    }
  };
  const activeStepEl = document.querySelector('.tm-form-step.active');
  if (actionsBar && activeStepEl && stepActions[activeStepEl.dataset.step]) actionsBar.appendChild(stepActions[activeStepEl.dataset.step]);
  window.bookingShowStep = showStep;
  const showBookingError = (msg) => {
    const alertBox = document.getElementById('errorAlert');
    if (!alertBox) return;
    alertBox.textContent = msg;
    alertBox.classList.remove('d-none');
    if (alertBox.scrollIntoView) alertBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };
  const markInvalid = (id, invalid) => {
    const f = document.getElementById(id);
    if (f) f.classList.toggle('is-invalid', !!invalid);
  };
  document.getElementById('nextStep1')?.addEventListener('click', () => { if (selectedPackage) showStep(2); });
  document.getElementById('nextStep2')?.addEventListener('click', () => {
    const city = document.getElementById('departure_city')?.value.trim() || '';
    const state = document.getElementById('departure_state')?.value.trim() || '';
    const date = document.getElementById('travel_date')?.value || '';
    markInvalid('departure_city', !city);
    markInvalid('departure_state', !state);
    markInvalid('travel_date', !date);
    if (!city || !state) { showBookingError('Please enter your departure city and state'); document.getElementById(!city ? 'departure_city' : 'departure_state')?.focus(); return; }
    if (!date) { showBookingError('Please select a travel date'); document.getElementById('travel_date')?.focus(); return; }
    showStep(3);
  });
  document.getElementById('nextStep3')?.addEventListener('click', () => {
    const travelers = parseInt(document.getElementById('travelers')?.value, 10);
    markInvalid('travelers', !(travelers >= 1 && travelers <= 20));
    if (!(travelers >= 1 && travelers <= 20)) { showBookingError('Travelers must be between 1 and 20'); document.getElementById('travelers')?.focus(); return; }
    if (selectedPackage && travelers > selectedPackage.maxTravelers) { markInvalid('travelers', true); showBookingError(`This package supports up to ${selectedPackage.maxTravelers} travelers`); return; }
    showStep(4);
  });
  document.getElementById('prevStep2')?.addEventListener('click', () => showStep(1));
  document.getElementById('prevStep3')?.addEventListener('click', () => showStep(2));
  document.getElementById('prevStep4')?.addEventListener('click', () => showStep(3));
  if (presetPackageId && presetDepartureCity) showStep(2);
});

let selectedPackage = null;
let pricingBreakdown = null;

function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function formatCurrency(amount) {
  if (amount === null || amount === undefined) return '₹0';
  return '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

async function loadPackages(presetId = null) {
  const loading = document.getElementById('packagesLoading');
  const errorDiv = document.getElementById('packagesError');
  const list = document.getElementById('packagesList');

  loading.style.display = 'block';
  errorDiv.classList.add('d-none');

  try {
    let packages = [];
    let page = 1;
    let totalPages = 1;
    while (page <= totalPages) {
      const response = await Auth.apiRequest(`/packages?limit=50&page=${page}&sort=name`);
      const batch = response.data || [];
      packages = packages.concat(batch);
      totalPages = (response.pagination && response.pagination.totalPages) || 1;
      const total = response.pagination && typeof response.pagination.total === 'number' ? response.pagination.total : null;
      if (batch.length === 0 || (total !== null && packages.length >= total)) break;
      page++;
    }

    if (presetId && !packages.some(p => String(p.id) === String(presetId))) {
      try {
        const single = await Auth.apiRequest(`/packages/${presetId}`);
        const sp = single.data && (single.data.package || single.data);
        if (sp && sp.id) packages.unshift(sp);
      } catch (e) {
        console.warn('Preset package fetch failed:', e);
      }
    }

    if (packages.length === 0) {
      list.innerHTML = `
        <div class="text-center py-4">
          <i class="fas fa-box fa-3x text-muted mb-3"></i>
          <p class="text-muted">No packages available</p>
        </div>`;
      return;
    }

    list.innerHTML = packages.map(pkg => `
      <div class="package-option" data-package-id="${pkg.id}" data-price="${pkg.price_per_person || 0}" data-max-travelers="${pkg.max_travelers}" data-duration="${pkg.duration_days}" data-destination="${escapeHtml(pkg.destination_name || '')}">
        <div class="d-flex justify-content-between align-items-center mb-2">
          <span class="package-name">${escapeHtml(pkg.name)}</span>
          <span class="badge bg-primary">${pkg.price_per_person ? formatCurrency(pkg.price_per_person) + '/person' : 'Estimated price'}</span>
        </div>
        <div class="package-meta d-flex gap-3">
          <span><i class="fas fa-map-marker-alt me-1"></i>${escapeHtml(pkg.destination_name)}</span>
          <span><i class="fas fa-clock me-1"></i>${pkg.duration_days} days</span>
          <span><i class="fas fa-users me-1"></i>Max ${pkg.max_travelers}</span>
        </div>
      </div>
    `).join('');

    document.querySelectorAll('.package-option').forEach(option => {
      option.addEventListener('click', () => {
        document.querySelectorAll('.package-option').forEach(o => o.classList.remove('selected'));
        option.classList.add('selected');
        selectedPackage = {
          id: parseInt(option.dataset.packageId),
          name: option.querySelector('.package-name').textContent.trim(),
          destination: option.dataset.destination,
          price: parseFloat(option.dataset.price) || 0,
          maxTravelers: parseInt(option.dataset.maxTravelers),
          duration: parseInt(option.dataset.duration)
        };
        updateSummary();
        updateSubmitButton();
        const nextBtn = document.getElementById('nextStep1');
        if (nextBtn) nextBtn.disabled = false;
      });
    });

    // Auto-select preset package
    if (presetId) {
      const presetOption = document.querySelector(`[data-package-id="${presetId}"]`);
      if (presetOption) {
        presetOption.click();
        if (presetOption.scrollIntoView) presetOption.scrollIntoView({ block: 'center' });
      }
    }
  } catch (error) {
    console.error('Failed to load packages:', error);
    errorDiv.textContent = error.message || 'Failed to load packages';
    errorDiv.classList.remove('d-none');
  } finally {
    loading.style.display = 'none';
  }
}

async function fetchPricing(packageId, departureCity, departureState, travelers, transportMode, travelDate) {
  try {
    const params = new URLSearchParams();
    params.append('departure_city', departureCity || '');
    params.append('departure_state', departureState || '');
    params.append('travelers', travelers);
    if (transportMode) params.append('transport_mode', transportMode);
    if (travelDate) params.append('travel_date', travelDate);

    const res = await Auth.apiRequest(`/pricing/packages/${packageId}?${params.toString()}`);
    if (res.success) {
      pricingBreakdown = res.data.breakdown;
      return res.data.breakdown;
    }
    return null;
  } catch (e) {
    console.warn('Pricing fetch failed:', e);
    return null;
  }
}

function setupFormHandlers(presetDepartureCity, presetDepartureState, presetTransportMode) {
  const form = document.getElementById('bookForm');
  let errorAlert = document.getElementById('errorAlert');
  if (!errorAlert && form) {
    errorAlert = document.createElement('div');
    errorAlert.id = 'errorAlert';
    errorAlert.className = 'tm-alert tm-alert--error d-none';
    errorAlert.setAttribute('role', 'alert');
    errorAlert.style.marginBottom = '16px';
    form.parentNode.insertBefore(errorAlert, form);
  }
  const showFormError = (msg) => {
    if (!errorAlert) return;
    errorAlert.textContent = msg;
    errorAlert.classList.remove('d-none');
    if (errorAlert.scrollIntoView) errorAlert.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Add departure fields to form DOM
  const bookingDetails = document.querySelector('.row.g-3');
  if (bookingDetails && !document.getElementById('departure_city')) {
    const departureHtml = `
      <div class="col-md-6">
        <label class="form-label fw-semibold">Departure City <span class="text-danger">*</span></label>
        <input type="text" class="form-control" id="departure_city" value="${escapeHtml(presetDepartureCity || '')}" placeholder="e.g. Bengaluru" required>
        <div class="form-text">City you are travelling from</div>
      </div>
      <div class="col-md-6">
        <label class="form-label fw-semibold">Departure State <span class="text-danger">*</span></label>
        <input type="text" class="form-control" id="departure_state" value="${escapeHtml(presetDepartureState || '')}" placeholder="e.g. Karnataka" required>
        <div class="form-text">State of departure city</div>
      </div>
      <div class="col-md-6">
        <label class="form-label fw-semibold">Transport Mode</label>
        <select class="form-select" id="transport_mode">
          <option value="">Select mode</option>
          <option value="train">Train</option>
          <option value="bus">Bus</option>
          <option value="flight">Flight</option>
          <option value="private_car">Private Car</option>
          <option value="self_drive">Self-Drive</option>
        </select>
      </div>
      <div class="col-md-6">
        <label class="form-label fw-semibold">Return Date</label>
        <input type="date" class="form-control" id="return_date">
        <div class="form-text">Optional return date</div>
      </div>
    `;
    bookingDetails.insertAdjacentHTML('afterend', departureHtml);
  }

  const existingCity = document.getElementById('departure_city');
  if (existingCity && presetDepartureCity) existingCity.value = presetDepartureCity;
  const existingState = document.getElementById('departure_state');
  if (existingState && presetDepartureState) existingState.value = presetDepartureState;

  if (presetTransportMode) {
    const sel = document.getElementById('transport_mode');
    if (sel) sel.value = presetTransportMode;
  }

  document.getElementById('travelers').addEventListener('change', handleTravelersChange);
  document.getElementById('travelers').addEventListener('input', handleTravelersChange);
  document.getElementById('departure_city')?.addEventListener('change', handleDepartureChange);
  document.getElementById('departure_state')?.addEventListener('change', handleDepartureChange);
  ['departure_city', 'departure_state', 'travel_date', 'travelers'].forEach(id => {
    document.getElementById(id)?.addEventListener('input', (e) => {
      e.target.classList.remove('is-invalid');
      updateSummary();
      updateSubmitButton();
    });
  });
  document.getElementById('transport_mode')?.addEventListener('change', handleTransportChange);
  document.getElementById('travel_date')?.addEventListener('change', handleDateChange);
  document.getElementById('return_date')?.addEventListener('change', handleDateChange);

  async function handleTravelersChange() { await refreshPricing(); updateSummary(); }
  async function handleDepartureChange() { await refreshPricing(); updateSummary(); }
  async function handleTransportChange() { await refreshPricing(); updateSummary(); }
  async function handleDateChange() { await refreshPricing(); updateSummary(); }

  async function refreshPricing() {
    if (!selectedPackage) return;
    const departureCity = document.getElementById('departure_city')?.value.trim() || '';
    const departureState = document.getElementById('departure_state')?.value.trim() || '';
    const travelers = document.getElementById('travelers').value;
    const transportMode = document.getElementById('transport_mode')?.value || '';
    const travelDate = document.getElementById('travel_date').value;

    const b = await fetchPricing(selectedPackage.id, departureCity, departureState, travelers, transportMode, travelDate);
    if (b) {
      updateSummaryWithBreakdown(b);
    }
    updateSubmitButton();
  }

  if (selectedPackage) {
    refreshPricing();
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (errorAlert) errorAlert.classList.add('d-none');

    if (!selectedPackage) {
      showFormError('Please select a package');
      if (window.bookingShowStep) window.bookingShowStep(1);
      return;
    }

    const travelDate = document.getElementById('travel_date').value;
    const travelers = parseInt(document.getElementById('travelers').value);
    const specialRequests = document.getElementById('special_requests').value.trim();
    const departureCity = document.getElementById('departure_city').value.trim();
    const departureState = document.getElementById('departure_state').value.trim();
    const transportMode = document.getElementById('transport_mode').value;
    const returnDate = document.getElementById('return_date').value;

    if (!travelDate) {
      showFormError('Please select a travel date');
      if (window.bookingShowStep) window.bookingShowStep(2);
      document.getElementById('travel_date')?.focus();
      return;
    }

    const today = new Date().toISOString().split('T')[0];
    if (travelDate < today) {
      showFormError('Travel date must be in the future');
      if (window.bookingShowStep) window.bookingShowStep(2);
      return;
    }

    if (!departureCity || !departureState) {
      showFormError('Departure city and state are required');
      if (window.bookingShowStep) window.bookingShowStep(2);
      document.getElementById(!departureCity ? 'departure_city' : 'departure_state')?.focus();
      return;
    }

    if (travelers < 1 || travelers > 20) {
      showFormError('Travelers must be between 1 and 20');
      if (window.bookingShowStep) window.bookingShowStep(3);
      return;
    }

    if (travelers > selectedPackage.maxTravelers) {
      showFormError(`This package supports up to ${selectedPackage.maxTravelers} travelers`);
      if (window.bookingShowStep) window.bookingShowStep(3);
      return;
    }

    const submitBtn = document.getElementById('submitBtn');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Creating Booking...';

    try {
      const payload = {
        package_id: selectedPackage.id,
        travel_date: travelDate,
        travelers: travelers,
        departure_city: departureCity,
        departure_state: departureState
      };

      if (transportMode) {
        payload.transport_mode = transportMode;
      }

      if (returnDate) {
        payload.return_date = returnDate;
      }

      if (specialRequests) {
        payload.special_requests = specialRequests;
      }

      const response = await Auth.apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (response.success && response.data) {
        displayBookingResult(response.data, pricingBreakdown);
      } else {
        showFormError(response.message || 'Failed to create booking');
      }
    } catch (error) {
      showFormError(error.message || 'Failed to create booking');
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = '<i class="fas fa-ticket-pen me-2"></i>Confirm Booking';
    }
  });
}

function updateSummary() {
  const summary = document.getElementById('selectedPackage');
  if (!selectedPackage) return;

  const travelers = parseInt(document.getElementById('travelers').value) || 1;

  if (pricingBreakdown) {
    summary.innerHTML = `
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Package:</span>
        <strong>${escapeHtml(selectedPackage.name)}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Destination:</span>
        <strong>${escapeHtml(selectedPackage.destination)}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Departure:</span>
        <strong>${document.getElementById('departure_city')?.value || '-'}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Travelers:</span>
        <strong>${travelers}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Transport:</span>
        <strong>${({ train: 'Train', bus: 'Bus', flight: 'Flight', private_car: 'Private Car', self_drive: 'Self-Drive' })[document.getElementById('transport_mode')?.value] || document.getElementById('transport_mode')?.value || '-'}</strong>
      </div>
      <hr>
      <div class="d-flex justify-content-between mb-1">
        <span class="text-muted small">Estimated per person:</span>
        <strong class="small">${formatCurrency(pricingBreakdown.total_per_person)}</strong>
      </div>
      <div class="d-flex justify-content-between">
        <span class="fw-bold">Estimated Total:</span>
        <strong class="text-primary fs-5">${formatCurrency(pricingBreakdown.total_booking)}</strong>
      </div>
      <div class="form-text small text-warning">
        <i class="fas fa-exclamation-triangle me-1"></i> Price is an estimate. Final amount confirmed on booking.
      </div>
    `;
  } else {
    const total = selectedPackage.price * travelers;
    summary.innerHTML = `
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Package:</span>
        <strong>${escapeHtml(selectedPackage.name)}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
          <span class="text-muted">Price per person:</span>
          <strong>${selectedPackage.price ? formatCurrency(selectedPackage.price) : 'Estimated'}</strong>
      </div>
      <div class="d-flex justify-content-between mb-2">
        <span class="text-muted">Travelers:</span>
        <strong>${travelers}</strong>
      </div>
      <hr>
      <div class="d-flex justify-content-between">
          <span class="fw-bold">Total:</span>
          <strong class="text-primary fs-5">${selectedPackage.price ? formatCurrency(total) : '—'}</strong>
      </div>
      <div class="form-text small text-muted">
        Select departure city to see detailed price breakdown.
      </div>
    `;
  }
}

function updateSummaryWithBreakdown(b) {
  pricingBreakdown = b;
  updateSummary();
}

function updateSubmitButton() {
  const submitBtn = document.getElementById('submitBtn');
  if (!submitBtn) return;
  submitBtn.disabled = !selectedPackage;
  submitBtn.title = selectedPackage ? '' : 'Select a package first';
}

function displayBookingResult(booking, breakdown) {
  document.getElementById('resultBookingId').textContent = booking.booking_id;
  document.getElementById('resultPackage').textContent = booking.package_name;
  document.getElementById('resultDestination').textContent = booking.destination_name;
  document.getElementById('resultTravelers').textContent = booking.travelers;
  document.getElementById('resultTotal').textContent = formatCurrency(booking.total_amount);

  document.getElementById('bookingResult').style.display = 'block';
  const resultWrap = document.getElementById('bookingResult').parentElement;
  if (resultWrap) resultWrap.style.gridColumn = '1 / -1';
  document.getElementById('bookingForm').style.display = 'none';
  const summaryAside = document.querySelector('.tm-order-summary');
  if (summaryAside) summaryAside.style.display = 'none';
  const actionsBar = document.getElementById('stepActionsBar');
  if (actionsBar) actionsBar.style.display = 'none';
  document.getElementById('errorAlert')?.classList.add('d-none');

  document.getElementById('bookingResult').scrollIntoView({ behavior: 'smooth' });
}
