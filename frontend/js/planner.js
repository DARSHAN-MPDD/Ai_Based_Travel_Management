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

  const today = new Date().toISOString().split('T')[0];
  document.getElementById('start_date_main').min = today;
  document.getElementById('end_date_main').min = today;

  await loadDestinations();
  loadRecentItineraries();
  setupFormHandlers();
});

async function loadDestinations() {
  try {
    // The API caps each page at 50 destinations, so page through every
    // result and list ALL destinations in the dropdown (not just page 1).
    const pageSize = 50;
    let page = 1;
    let totalPages = 1;
    const destinations = [];
    const seen = new Set();

    do {
      const response = await Auth.apiRequest(`/destinations?limit=${pageSize}&page=${page}`);
      const batch = response.data || [];
      batch.forEach(dest => {
        if (dest && dest.id && !seen.has(dest.id)) {
          seen.add(dest.id);
          destinations.push(dest);
        }
      });
      totalPages = response.pagination?.totalPages || 1;
      page++;
    } while (page <= totalPages);

    const select = document.getElementById('destination_id_main');
    if (!select) return;
    
    select.innerHTML = '<option value="" disabled selected>Select a destination</option>';
    
    destinations.forEach(dest => {
      const option = document.createElement('option');
      option.value = dest.id;
      const location = dest.location || '';
      const category = dest.category || '';
      option.textContent = `${dest.name}${location ? ` (${location})` : ''}${category ? ` - ${category}` : ''}`;
      option.dataset.category = dest.category || '';
      option.dataset.estimatedBudget = dest.estimated_budget || 20000;
      option.dataset.recommendedDuration = dest.recommended_duration || 3;
      select.appendChild(option);
    });

    select.addEventListener('change', () => {
      const selected = select.options[select.selectedIndex];
      if (selected.value) {
        const durationInput = document.getElementById('duration_main');
        const budgetInput = document.getElementById('budget_main');
        
        if (!durationInput.value || durationInput.value === '3') {
          durationInput.value = selected.dataset.recommendedDuration || 3;
        }
        if (!budgetInput.value || budgetInput.value === '20000') {
          budgetInput.value = selected.dataset.estimatedBudget || 20000;
        }
      }
    });
  } catch (error) {
    console.error('Failed to load destinations:', error);
    showError('Failed to load destinations. Please refresh the page.');
  }
}

function setupFormHandlers() {
  const mainForm = document.getElementById('plannerFormMain');
  
  if (mainForm) {
    mainForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      await generateItinerary();
    });
  }

  document.getElementById('resetBtnMain').addEventListener('click', () => resetForm());
}

function getFormData() {
  return {
    destination_id: parseInt(document.getElementById('destination_id_main')?.value) || 0,
    duration: parseInt(document.getElementById('duration_main')?.value) || 3,
    budget: parseFloat(document.getElementById('budget_main')?.value) || 20000,
    travelers: parseInt(document.getElementById('travelers_main')?.value) || 1,
    interests: [],
    pace: document.getElementById('pace_main')?.value || 'balanced',
    start_date: document.getElementById('start_date_main')?.value || undefined
  };
}

function getGenerateBtn() {
  const form = document.getElementById('plannerFormMain');
  return form?.querySelector('.tm-btn-generate');
}

async function generateItinerary() {
  const generateBtn = getGenerateBtn();
  const loadingContainer = document.getElementById('loadingContainer');
  const errorContainer = document.getElementById('errorContainer');
  const resultContainer = document.getElementById('itineraryResult');
  const emptyState = document.getElementById('emptyState');

  const payload = getFormData();

  if (!payload.destination_id) {
    showError('Please select a destination');
    return;
  }

  generateBtn.disabled = true;
  generateBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Generating...';
  loadingContainer.style.display = 'flex';
  emptyState.style.display = 'none';
  resultContainer.style.display = 'none';
  hideError();

  try {
    const response = await Auth.apiRequest('/itinerary', {
      method: 'POST',
      body: JSON.stringify(payload)
    });

    loadingContainer.style.display = 'none';
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-magic me-2"></i><span>Generate Itinerary</span><i class="fas fa-sparkles tm-btn-sparkle"></i>';

    if (response.success && response.data) {
      hideError();
      displayItinerary(response.data, payload);
      resultContainer.style.display = 'block';
      emptyState.style.display = 'none';
      updateActionButtons(true);
      resultContainer.scrollIntoView({ behavior: 'smooth' });
    } else {
      emptyState.style.display = 'flex';
      showError(response && response.message ? response.message : 'Failed to generate itinerary');
    }
  } catch (error) {
    loadingContainer.style.display = 'none';
    emptyState.style.display = 'flex';
    generateBtn.disabled = false;
    generateBtn.innerHTML = '<i class="fas fa-magic me-2"></i><span>Generate Itinerary</span><i class="fas fa-sparkles tm-btn-sparkle"></i>';
    showError((error && error.message) ? error.message : 'Failed to generate itinerary. Please try again.');
  }
}

function resetForm() {
  const form = document.getElementById('plannerFormMain');
  if (form) form.reset();
  
  const today = new Date().toISOString().split('T')[0];
  document.getElementById('start_date_main').min = today;
  document.getElementById('end_date_main').min = today;
  
  document.getElementById('itineraryResult').style.display = 'none';
  document.getElementById('emptyState').style.display = 'flex';
  document.getElementById('loadingContainer').style.display = 'none';
  document.getElementById('errorContainer').classList.add('d-none');
  hideError();
  updateActionButtons(false);
}

function displayItinerary(data, payload) {
  document.getElementById('summaryDestination').textContent = data.destination?.name || 'Selected destination';
  document.getElementById('summaryDuration').textContent = `${data.duration} days`;
  document.getElementById('summaryTravelers').textContent = data.number_of_travelers ?? data.travelers ?? payload.travelers ?? '';
  document.getElementById('summaryBudget').textContent = formatCurrency(data.budget);

  const budgetStatusContainer = document.getElementById('budgetStatusContainer');
  const budgetStatusBadge = document.getElementById('budgetStatusBadge');
  
  budgetStatusBadge.textContent = formatBudgetStatus(data.budget_status);
  budgetStatusBadge.className = `tm-budget-badge ${getBudgetStatusClass(data.budget_status)}`;

  const breakdownContainer = document.getElementById('budgetBreakdown');
  breakdownContainer.innerHTML = '';
  
  const breakdown = data.budget_breakdown;
  const categories = [
    { key: 'transportation', label: 'Transport', icon: 'fa-bus' },
    { key: 'accommodation', label: 'Accommodation', icon: 'fa-hotel' },
    { key: 'food', label: 'Food', icon: 'fa-utensils' },
    { key: 'activities', label: 'Activities', icon: 'fa-ticket-alt' },
    { key: 'miscellaneous', label: 'Misc', icon: 'fa-ellipsis-h' }
  ];

  categories.forEach(cat => {
    const value = breakdown[cat.key] || 0;
    const col = document.createElement('div');
    col.innerHTML = `
      <div class="budget-category-card">
        <i class="fas ${cat.icon}"></i>
        <div class="budget-category-label">${cat.label}</div>
        <div class="budget-category-value">${formatCurrency(value)}</div>
      </div>
    `;
    breakdownContainer.appendChild(col);
  });

  const totalRow = document.createElement('div');
  totalRow.style.gridColumn = '1 / -1';
  totalRow.innerHTML = `
    <div class="budget-total">
      <span>Total Estimated Cost</span>
      <span>${formatCurrency(data.total_estimated_cost)}</span>
    </div>
  `;
  breakdownContainer.appendChild(totalRow);

  if (data.budget_difference !== undefined) {
    const diffRow = document.createElement('div');
    diffRow.style.gridColumn = '1 / -1';
    const diffClass = data.budget_difference >= 0 ? 'text-success' : 'text-danger';
    const diffText = data.budget_difference >= 0 
      ? `Remaining: ${formatCurrency(data.budget_difference)}`
      : `Over Budget: ${formatCurrency(Math.abs(data.budget_difference))}`;
    diffRow.innerHTML = `<div class="budget-difference ${diffClass}">${diffText}</div>`;
    breakdownContainer.appendChild(diffRow);
  }

  const suggestionsContainer = document.getElementById('suggestionsContainer');
  const suggestionsList = document.getElementById('suggestionsList');
  
  if (data.suggestions && data.suggestions.length > 0) {
    suggestionsContainer.style.display = 'block';
    suggestionsList.innerHTML = data.suggestions.map(s => `
      <li class="suggestion-item">
        <span class="suggestion-category">${s.category}</span>
        <span class="suggestion-text">${s.suggestion}</span>
        <span class="suggestion-savings">${formatCurrency(s.potential_savings)}</span>
      </li>
    `).join('');
  } else {
    suggestionsContainer.style.display = 'none';
  }

  const assumptionsContainer = document.createElement('div');
  assumptionsContainer.style.gridColumn = '1 / -1';
  assumptionsContainer.style.marginTop = 'var(--tm-space-4)';
  assumptionsContainer.style.paddingTop = 'var(--tm-space-4)';
  assumptionsContainer.style.borderTop = '1px solid var(--cl-border)';
  assumptionsContainer.innerHTML = `
    <h5 style="font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: var(--tm-text-base); font-weight: 700; color: var(--cl-text); margin-bottom: var(--tm-space-3);">
      <i class="fas fa-info-circle me-2" style="color: var(--cl-info);"></i>Budget Assumptions
    </h5>
    <ul style="list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: var(--tm-space-2);">
      ${(data.assumptions || []).map(a => `
        <li style="font-size: var(--tm-text-sm); color: var(--cl-text-secondary); display: flex; align-items: center; gap: var(--tm-space-2);">
          <i class="fas fa-check-circle" style="color: var(--cl-success); font-size: var(--tm-text-xs);"></i>
          ${a}
        </li>
      `).join('')}
    </ul>
  `;
  breakdownContainer.appendChild(assumptionsContainer);

  if (data.pace) {
    const paceLabels = {
      'relaxed': 'Relaxed - Light schedule, more free time',
      'balanced': 'Balanced - Moderate schedule',
      'packed': 'Packed - Full schedule, maximize experiences'
    };
    const paceContainer = document.createElement('div');
    paceContainer.style.gridColumn = '1 / -1';
    paceContainer.style.marginTop = 'var(--tm-space-4)';
    paceContainer.style.padding = 'var(--tm-space-4)';
    paceContainer.style.background = 'var(--cl-info-soft)';
    paceContainer.style.borderRadius = 'var(--tm-radius)';
    paceContainer.style.border = '1px solid var(--cl-info)';
    paceContainer.innerHTML = `
      <h5 style="font-family: 'Plus Jakarta Sans', 'Inter', sans-serif; font-size: var(--tm-text-base); font-weight: 700; color: var(--cl-info-text); margin-bottom: var(--tm-space-2);">
        <i class="fas fa-running me-2"></i>Travel Pace: ${data.pace.charAt(0).toUpperCase() + data.pace.slice(1)}
      </h5>
      <p style="font-size: var(--tm-text-sm); color: var(--cl-info-text); margin: 0;">${paceLabels[data.pace] || ''}</p>
      ${data.match_score ? `<div style="margin-top: var(--tm-space-2);"><small style="color: var(--cl-info-text);">AI Match Score: <strong>${data.match_score}%</strong></small></div>` : ''}
    `;
    breakdownContainer.appendChild(paceContainer);
  }

  const daysContainer = document.getElementById('itineraryDays');
  daysContainer.innerHTML = data.days.map((day, index) => `
    <div class="day-card" style="animation-delay: ${index * 0.08}s;">
      <div class="day-header">
        <h6 class="mb-1"><i class="fas fa-calendar-day me-1"></i>${day.day_title || `Day ${day.day_number}`}</h6>
        <span class="day-number-badge">Day ${day.day_number}</span>
      </div>
      <div class="day-activities">
        <div class="activity-slot">
          <span class="activity-time morning"><i class="fas fa-sun me-1"></i>Morning</span>
          <span class="activity-text">${day.morning_activity || 'Free time'}</span>
        </div>
        <div class="activity-slot">
          <span class="activity-time afternoon"><i class="fas fa-cloud-sun me-1"></i>Afternoon</span>
          <span class="activity-text">${day.afternoon_activity || 'Free time'}</span>
        </div>
        <div class="activity-slot">
          <span class="activity-time evening"><i class="fas fa-moon me-1"></i>Evening</span>
          <span class="activity-text">${day.evening_activity || 'Free time'}</span>
        </div>
      </div>
      ${day.notes ? `<div class="day-notes"><i class="fas fa-lightbulb me-1 text-warning"></i>${day.notes}</div>` : ''}
      <div class="day-cost">
        <i class="fas fa-rupee-sign me-1"></i>Estimated Cost: ${formatCurrency(day.estimated_cost || 0)}
      </div>
      ${day.cost_breakdown ? `
      <div class="day-cost-breakdown">
        <strong>Cost Breakdown:</strong>
        <div class="row g-1 mt-1">
          <div class="col-6 col-md-3"><span class="text-muted">Transport:</span> ${formatCurrency(day.cost_breakdown.transportation || 0)}</div>
          <div class="col-6 col-md-3"><span class="text-muted">Accommodation:</span> ${formatCurrency(day.cost_breakdown.accommodation || 0)}</div>
          <div class="col-6 col-md-3"><span class="text-muted">Food:</span> ${formatCurrency(day.cost_breakdown.food || 0)}</div>
          <div class="col-6 col-md-3"><span class="text-muted">Activities:</span> ${formatCurrency(day.cost_breakdown.activities || 0)}</div>
          <div class="col-6 col-md-3"><span class="text-muted">Misc:</span> ${formatCurrency(day.cost_breakdown.miscellaneous || 0)}</div>
        </div>
      </div>
      ` : ''}
    </div>
  `).join('');

  const saveBtn = document.getElementById('saveItineraryBtn');
  saveBtn.style.display = 'inline-flex';
  saveBtn.onclick = async () => {
    saveBtn.disabled = true;
    saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Saving...';
    
    try {
      const response = await Auth.apiRequest('/itinerary', {
        method: 'POST',
        body: JSON.stringify({
          destination_id: payload.destination_id,
          duration: payload.duration,
          budget: payload.budget,
          travelers: payload.travelers,
          interests: [],
          travel_type: payload.travel_type,
          pace: payload.pace,
          start_date: payload.start_date
        })
      });
      
      if (response.success) {
        saveBtn.innerHTML = '<i class="fas fa-check me-1"></i>Saved!';
        saveBtn.classList.remove('tm-btn--outline');
        saveBtn.classList.add('tm-btn--secondary');
        loadRecentItineraries();
      }
    } catch (error) {
      saveBtn.innerHTML = '<i class="fas fa-save me-1"></i>Save';
      saveBtn.disabled = false;
      alert('Failed to save itinerary: ' + error.message);
    }
  };
}

async function loadRecentItineraries() {
  try {
    const response = await Auth.apiRequest('/itinerary?limit=5');
    const container = document.getElementById('recentItineraries');
    if (!container) return;
    
    if (!response.data || response.data.length === 0) {
      container.innerHTML = `
        <div class="text-center py-3">
          <i class="fas fa-route fa-2x text-muted mb-2"></i>
          <p class="text-muted small mb-2">No saved itineraries yet</p>
          <small class="text-muted">Create one using the planner</small>
        </div>
      `;
      return;
    }

    container.innerHTML = response.data.map(itinerary => {
      const destName = itinerary.destination.name || '';
      const localImg = DestinationImages ? DestinationImages.getPrimaryImage(destName) : '';
      return `
        <a href="itinerary.html?id=${itinerary.itinerary_id}" class="recent-itinerary-item text-decoration-none">
          <div class="recent-itinerary-info">
            ${localImg ? `<img src="${localImg}" alt="${destName}" class="me-2 align-middle" style="width:36px;height:36px;object-fit:cover;border-radius:6px;" onerror="this.style.display='none';">` : ''}
            <div class="recent-itinerary-destination">${itinerary.destination.name}</div>
            <div class="recent-itinerary-meta">
              <span>${itinerary.duration} days</span>
              <span>${itinerary.travelers} traveler${itinerary.travelers > 1 ? 's' : ''}</span>
              <span>${formatCurrency(itinerary.budget)}</span>
            </div>
          </div>
          <div class="recent-itinerary-cost">
            ${formatCurrency(itinerary.total_estimated_cost)}
          </div>
        </a>
      `;
    }).join('');
  } catch (error) {
    console.error('Failed to load recent itineraries:', error);
    const container = document.getElementById('recentItineraries');
    if (container) {
      container.innerHTML = `
        <div class="text-center py-3">
          <p class="text-muted small mb-0">Unable to load recent itineraries</p>
        </div>
      `;
    }
  }
}

function updateActionButtons(show) {
  const saveBtn = document.getElementById('saveItineraryBtn');
  const shareBtn = document.getElementById('shareItineraryBtn');
  const bookBtn = document.getElementById('bookFromItineraryBtn');
  const badge = document.getElementById('itineraryBadge');
  
  if (show) {
    saveBtn.style.display = 'inline-flex';
    shareBtn.style.display = 'inline-flex';
    bookBtn.style.display = 'inline-flex';
    badge.style.display = 'inline-flex';
  } else {
    saveBtn.style.display = 'none';
    shareBtn.style.display = 'none';
    bookBtn.style.display = 'none';
    badge.style.display = 'none';
  }
}

function hideError() {
  const errorContainer = document.getElementById('errorContainer');
  const errorMessage = document.getElementById('errorMessage');
  if (errorMessage) errorMessage.textContent = '';
  if (errorContainer) errorContainer.classList.add('d-none');
}

function showError(message) {
  const errorContainer = document.getElementById('errorContainer');
  const errorMessage = document.getElementById('errorMessage');
  const text = (message != null && String(message).trim()) ? String(message).trim() : 'An unexpected error occurred. Please try again.';
  if (errorMessage) errorMessage.textContent = text;
  if (errorContainer) {
    errorContainer.classList.remove('d-none');
    errorContainer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }
}

function formatCurrency(amount) {
  if (amount === null || amount === undefined) return '₹0';
  return '₹' + Number(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function formatBudgetStatus(status) {
  const labels = {
    'within_budget': 'Within Budget',
    'near_budget': 'Near Budget',
    'over_budget': 'Over Budget'
  };
  return labels[status] || status;
}

function getBudgetStatusClass(status) {
  const classes = {
    'within_budget': 'bg-success',
    'near_budget': 'bg-warning',
    'over_budget': 'bg-danger'
  };
  return classes[status] || 'bg-secondary';
}