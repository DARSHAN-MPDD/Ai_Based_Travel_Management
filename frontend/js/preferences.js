const BUDGET_RANGE_VALUES = {
  'Budget (Below ₹5,000)': { min: 0, max: 5000 },
  'Moderate (₹5,000–₹15,000)': { min: 5000, max: 15000 },
  'Premium (₹15,000–₹30,000)': { min: 15000, max: 30000 },
  'Luxury (Above ₹30,000)': { min: 30000, max: 100000 }
};

const SCORE_FIELDS = [
  'nature_interest',
  'adventure_interest',
  'beach_interest',
  'history_interest',
  'culture_interest',
  'food_interest',
  'photography_interest',
  'shopping_interest'
];

const MULTI_SELECT_FIELDS = [
  'preferred_travel_types',
  'preferred_destinations',
  'preferred_activities'
];

function showAlert(message, type) {
  const alert = document.getElementById('prefAlert');
  alert.className = 'alert alert-' + type;
  alert.textContent = message;
  alert.classList.remove('d-none');
}

function hideAlert() {
  const alert = document.getElementById('prefAlert');
  alert.classList.add('d-none');
}

function setRangeValue(name) {
  const input = document.querySelector('input[name="' + name + '"]');
  const label = document.getElementById('val' + name.charAt(0).toUpperCase() + name.slice(1));
  if (input && label) {
    label.textContent = input.value;
  }
}

function getSelectedOptions(name) {
  const select = document.querySelector('select[name="' + name + '"]');
  if (!select) return [];
  return Array.from(select.selectedOptions).map(o => o.value);
}

function collectFormData() {
  const form = document.getElementById('preferencesForm');
  const formData = new FormData(form);
  const data = {};

  for (const [key, value] of formData.entries()) {
    if (SCORE_FIELDS.includes(key)) {
      data[key] = value === '' ? 0 : parseInt(value);
    } else if (key === 'budget_min' || key === 'budget_max') {
      data[key] = value === '' ? null : parseFloat(value);
    } else if (key === 'preferred_duration') {
      data[key] = value === '' ? null : parseInt(value);
    } else {
      data[key] = value;
    }
  }

  MULTI_SELECT_FIELDS.forEach(field => {
    data[field] = getSelectedOptions(field);
  });

  return data;
}

function populateForm(prefs) {
  if (!prefs) return;

  const map = {
    budget_min: 'budget_min',
    budget_max: 'budget_max',
    preferred_duration: 'preferred_duration',
    travel_style: 'travel_style',
    preferred_travel_pace: 'preferred_travel_pace',
    budget_preference: 'budget_preference',
    accommodation_preference: 'accommodation_preference',
    dietary_preference: 'dietary_preference',
    preferred_trip_duration: 'preferred_trip_duration',
    additional_requirements: 'additional_requirements'
  };

  Object.keys(map).forEach(key => {
    const input = document.querySelector('input[name="' + key + '"], select[name="' + key + '"], textarea[name="' + key + '"]');
    if (input && prefs[key] !== null && prefs[key] !== undefined) {
      if (input.type === 'checkbox' || input.type === 'radio') {
        input.checked = prefs[key];
      } else {
        input.value = prefs[key];
      }
    }
  });

  SCORE_FIELDS.forEach(field => {
    const input = document.querySelector('input[name="' + field + '"]');
    const label = document.getElementById('val' + field.charAt(0).toUpperCase() + field.slice(1));
    const value = prefs[field] != null ? prefs[field] : 50;
    if (input) input.value = value;
    if (label) label.textContent = value;
  });

  MULTI_SELECT_FIELDS.forEach(field => {
    const select = document.querySelector('select[name="' + field + '"]');
    const values = prefs[field] || [];
    if (select) {
      Array.from(select.options).forEach(option => {
        option.selected = values.includes(option.value);
      });
    }
  });

  if (prefs.budget_preference && BUDGET_RANGE_VALUES[prefs.budget_preference]) {
    const r = BUDGET_RANGE_VALUES[prefs.budget_preference];
    const minInput = document.querySelector('input[name="budget_min"]');
    const maxInput = document.querySelector('input[name="budget_max"]');
    if (minInput && prefs.budget_min == null) minInput.value = r.min;
    if (maxInput && prefs.budget_max == null) maxInput.value = r.max;
  }
}

function setLoading(loading) {
  const btn = document.getElementById('savePrefBtn');
  const text = btn.querySelector('.btn-text');
  const spinner = document.getElementById('savePrefSpinner');
  if (loading) {
    btn.disabled = true;
    if (text) text.style.display = 'none';
    if (spinner) spinner.classList.remove('d-none');
  } else {
    btn.disabled = false;
    if (text) text.style.display = 'inline';
    if (spinner) spinner.classList.add('d-none');
  }
}

document.addEventListener('DOMContentLoaded', function() {
  if (!Auth.isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }

  updateAuthUI();

  const tmLogoutBtn = document.getElementById('tmLogoutBtn');
  if (tmLogoutBtn) {
    tmLogoutBtn.addEventListener('click', function(e) {
      e.preventDefault();
      Auth.logout();
    });
  }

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

  SCORE_FIELDS.forEach(field => {
    const input = document.querySelector('input[name="' + field + '"]');
    if (input) {
      input.addEventListener('input', () => setRangeValue(field));
      setRangeValue(field);
    }
  });

  const budgetPrefSelect = document.querySelector('select[name="budget_preference"]');
  if (budgetPrefSelect) {
    budgetPrefSelect.addEventListener('change', function() {
      const r = BUDGET_RANGE_VALUES[this.value];
      if (r) {
        document.querySelector('input[name="budget_min"]').value = r.min;
        document.querySelector('input[name="budget_max"]').value = r.max;
      }
    });
  }

  const form = document.getElementById('preferencesForm');
  form.addEventListener('submit', async function(e) {
    e.preventDefault();
    hideAlert();
    setLoading(true);

    try {
      const data = collectFormData();

      const response = await Auth.apiRequest('/preferences', {
        method: 'POST',
        body: JSON.stringify(data)
      });

      if (response.success) {
        showAlert('Preferences saved successfully! Your AI assistant will now use these for recommendations.', 'success');
        form.reset();
        SCORE_FIELDS.forEach(field => setRangeValue(field));
      } else {
        showAlert(response.message || 'Failed to save preferences', 'danger');
      }
    } catch (error) {
      showAlert(error.message || 'Failed to save preferences. Please try again.', 'danger');
    } finally {
      setLoading(false);
    }
  });

  Auth.apiRequest('/preferences', { method: 'GET' }).then(response => {
    if (response.success && response.data) {
      populateForm(response.data);
    }
  }).catch(_ => {
    // Silently ignore load errors; form starts empty
  });
});
