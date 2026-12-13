const BUDGET_RANGE_VALUES = {
  'Budget (Below ₹5,000)': { min: 0, max: 5000 },
  'Moderate (₹5,000–₹15,000)': { min: 5000, max: 15000 },
  'Premium (₹15,000–₹30,000)': { min: 15000, max: 30000 },
  'Luxury (Above ₹30,000)': { min: 30000, max: 100000 }
};

const SCORE_BY_CHIP = {
  nature: 'nature_interest',
  adventure: 'adventure_interest',
  beach: 'beach_interest',
  history: 'history_interest',
  culture: 'culture_interest',
  food: 'food_interest',
  photography: 'photography_interest',
  shopping: 'shopping_interest'
};

const EXTRA_CHIP_VALUES = ['wildlife', 'spiritual', 'relaxation'];

let currentUser = null;
let currentPrefs = null;

function userKey() {
  return currentUser && currentUser.id ? String(currentUser.id) : 'guest';
}

function showAlert(message, type) {
  const alert = document.getElementById('prefAlert');
  if (!alert) return;
  alert.className = 'alert alert-' + (type || 'success');
  alert.setAttribute('role', 'alert');
  alert.textContent = message;
  alert.classList.remove('d-none');
  alert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function hideAlert() {
  const alert = document.getElementById('prefAlert');
  if (alert) alert.classList.add('d-none');
}

function readLocal(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

function activatePanel(name) {
  document.querySelectorAll('.tm-preferences-panel').forEach(panel => {
    panel.classList.toggle('active', panel.id === 'panel-' + name);
  });
  document.querySelectorAll('.tm-preferences-nav .tm-nav-link[data-panel]').forEach(link => {
    link.classList.toggle('active', link.dataset.panel === name);
  });
}

function syncChip(chip, checked) {
  const input = chip.querySelector('input[type="checkbox"]');
  if (input) input.checked = checked;
  chip.classList.toggle('selected', checked);
}

function isChipChecked(chip) {
  const input = chip.querySelector('input[type="checkbox"]');
  return !!(input && input.checked);
}

function checkedValues(form, name) {
  return Array.from(form.querySelectorAll('input[name="' + name + '"]:checked')).map(i => i.value);
}

function setFieldValue(name, value) {
  const el = document.querySelector('[name="' + name + '"]');
  if (el && value !== null && value !== undefined) el.value = value;
}

async function savePreferences(payload, successMessage) {
  const response = await Auth.apiRequest('/preferences', {
    method: 'PUT',
    body: JSON.stringify(payload)
  });
  if (!response.success) {
    throw new Error(response.message || 'Failed to save preferences');
  }
  if (response.data) currentPrefs = response.data;
  showAlert(successMessage);
}

async function withSubmitLoading(form, handler) {
  const btn = form.querySelector('button[type="submit"]');
  if (btn) btn.disabled = true;
  try {
    await handler();
  } catch (error) {
    showAlert(error.message || 'Something went wrong. Please try again.', 'danger');
  } finally {
    if (btn) btn.disabled = false;
  }
}

function populatePreferences(prefs) {
  if (!prefs) return;
  currentPrefs = prefs;

  setFieldValue('budget_min', prefs.budget_min);
  setFieldValue('budget_max', prefs.budget_max);
  setFieldValue('budget_preference', prefs.budget_preference);
  if (prefs.budget_preference && BUDGET_RANGE_VALUES[prefs.budget_preference]) {
    const range = BUDGET_RANGE_VALUES[prefs.budget_preference];
    const minInput = document.getElementById('budget_min');
    const maxInput = document.getElementById('budget_max');
    if (minInput && prefs.budget_min == null) minInput.value = range.min;
    if (maxInput && prefs.budget_max == null) maxInput.value = range.max;
  }

  setFieldValue('preferred_duration', prefs.preferred_duration);
  setFieldValue('travel_style', prefs.travel_style);
  setFieldValue('preferred_travel_pace', prefs.preferred_travel_pace);

  setFieldValue('accommodation_preference', prefs.accommodation_preference);
  setFieldValue('dietary_preference', prefs.dietary_preference);
  setFieldValue('preferred_trip_duration', prefs.preferred_trip_duration);
  setFieldValue('additional_requirements', prefs.additional_requirements);

  const extraLocal = readLocal('prefExtraInterests:' + userKey(), []);
  document.querySelectorAll('#interestsForm .tm-interest-chip[data-interest]').forEach(chip => {
    const value = chip.dataset.interest;
    let checked;
    if (SCORE_BY_CHIP[value]) {
      checked = (parseInt(prefs[SCORE_BY_CHIP[value]], 10) || 0) >= 50;
    } else {
      checked = extraLocal.includes(value);
    }
    syncChip(chip, checked);
  });

  ['preferred_travel_types', 'preferred_destinations', 'preferred_activities'].forEach(field => {
    const values = Array.isArray(prefs[field]) ? prefs[field] : [];
    document.querySelectorAll('#categoriesForm .tm-interest-chip input[name="' + field + '"]').forEach(input => {
      syncChip(input.closest('.tm-interest-chip'), values.includes(input.value));
    });
  });
}

function loadLocalToggles(formId, storageKey) {
  const form = document.getElementById(formId);
  if (!form) return;
  const saved = readLocal(storageKey, null);
  if (!saved) return;
  form.querySelectorAll('input[type="checkbox"][name]').forEach(input => {
    if (Object.prototype.hasOwnProperty.call(saved, input.name)) {
      input.checked = !!saved[input.name];
    }
  });
}

function collectToggles(formId) {
  const form = document.getElementById(formId);
  const data = {};
  if (!form) return data;
  form.querySelectorAll('input[type="checkbox"][name]').forEach(input => {
    data[input.name] = input.checked;
  });
  return data;
}

function updatePasswordStrength() {
  const input = document.getElementById('newPassword');
  const meter = document.getElementById('passwordStrength');
  if (!input || !meter) return;
  if (!meter.querySelector('.tm-password-strength-bar')) {
    meter.innerHTML = '<div class="tm-password-strength-bar"></div>';
  }
  const value = input.value;
  if (!value) {
    meter.className = 'tm-password-strength';
    return;
  }
  let score = 0;
  if (value.length >= 6) score++;
  if (value.length >= 10) score++;
  if (/[a-z]/.test(value) && /[A-Z]/.test(value)) score++;
  if (/\d/.test(value)) score++;
  if (/[^A-Za-z0-9]/.test(value)) score++;
  const level = score <= 1 ? 'weak' : score === 2 ? 'fair' : score === 3 ? 'good' : 'strong';
  meter.className = 'tm-password-strength tm-password-strength--' + level;
}

function setProfileLoading(loading) {
  const btn = document.getElementById('savePrefBtn');
  if (!btn) return;
  const text = btn.querySelector('.btn-text');
  const spinner = document.getElementById('savePrefSpinner');
  btn.disabled = loading;
  if (text) text.style.display = loading ? 'none' : 'inline';
  if (spinner) spinner.classList.toggle('d-none', !loading);
}

document.addEventListener('DOMContentLoaded', function () {
  if (!Auth.isLoggedIn()) {
    window.location.href = 'login.html';
    return;
  }
  if (typeof Auth.updateAuthUI === 'function') Auth.updateAuthUI();
  currentUser = Auth.getCurrentUser();

  document.querySelectorAll('.tm-preferences-nav .tm-nav-link[data-panel]').forEach(link => {
    link.addEventListener('click', function (e) {
      e.preventDefault();
      hideAlert();
      activatePanel(link.dataset.panel);
    });
  });
  document.querySelectorAll('[data-panel-switch]').forEach(btn => {
    btn.addEventListener('click', function () {
      hideAlert();
      activatePanel(btn.dataset.panelSwitch);
    });
  });

  document.querySelectorAll('.tm-interest-chip').forEach(chip => {
    chip.addEventListener('click', function () {
      syncChip(chip, !isChipChecked(chip));
    });
  });

  const budgetPrefSelect = document.getElementById('budget_preference');
  if (budgetPrefSelect) {
    budgetPrefSelect.addEventListener('change', function () {
      const range = BUDGET_RANGE_VALUES[this.value];
      if (range) {
        document.getElementById('budget_min').value = range.min;
        document.getElementById('budget_max').value = range.max;
      }
    });
  }

  const newPasswordInput = document.getElementById('newPassword');
  if (newPasswordInput) newPasswordInput.addEventListener('input', updatePasswordStrength);
  updatePasswordStrength();

  loadLocalToggles('notificationsForm', 'prefNotifications:' + userKey());
  loadLocalToggles('privacyForm', 'prefPrivacy:' + userKey());

  const profileForm = document.getElementById('preferencesForm');
  profileForm.addEventListener('submit', async function (e) {
    e.preventDefault();
    hideAlert();
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (name.length < 2) {
      showAlert('Please enter your full name (at least 2 characters).', 'danger');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAlert('Please enter a valid email address.', 'danger');
      return;
    }
    if (newPassword) {
      if (!currentPassword) {
        showAlert('Enter your current password to set a new one.', 'danger');
        return;
      }
      if (newPassword.length < 6) {
        showAlert('New password must be at least 6 characters.', 'danger');
        return;
      }
      if (newPassword !== confirmPassword) {
        showAlert('New password and confirmation do not match.', 'danger');
        return;
      }
    }

    setProfileLoading(true);
    try {
      const response = await Auth.apiRequest('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ name, email, phone })
      });
      if (!response.success) {
        throw new Error(response.message || 'Failed to update profile');
      }

      if (newPassword) {
        const pwResponse = await Auth.apiRequest('/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword })
        });
        if (!pwResponse.success) {
          throw new Error(pwResponse.message || 'Profile updated, but password change failed');
        }
        document.getElementById('currentPassword').value = '';
        document.getElementById('newPassword').value = '';
        document.getElementById('confirmPassword').value = '';
        updatePasswordStrength();
      }

      const stored = Auth.getCurrentUser() || {};
      localStorage.setItem('user', JSON.stringify({ ...stored, name, email, phone }));
      currentUser = { ...currentUser, name, email, phone };
      showAlert('Profile saved successfully.');
    } catch (error) {
      showAlert(error.message || 'Failed to save profile. Please try again.', 'danger');
    } finally {
      setProfileLoading(false);
    }
  });

  document.getElementById('budgetForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    withSubmitLoading(e.target, async function () {
      const minRaw = document.getElementById('budget_min').value;
      const maxRaw = document.getElementById('budget_max').value;
      const min = minRaw === '' ? null : parseFloat(minRaw);
      const max = maxRaw === '' ? null : parseFloat(maxRaw);
      if (min !== null && max !== null && min > max) {
        throw new Error('Minimum budget cannot be greater than maximum budget.');
      }
      await savePreferences({
        budget_min: min,
        budget_max: max,
        budget_preference: document.getElementById('budget_preference').value || null
      }, 'Budget preferences saved successfully.');
    });
  });

  document.getElementById('tripForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    withSubmitLoading(e.target, async function () {
      const durationRaw = document.getElementById('preferred_duration').value;
      const duration = durationRaw === '' ? null : parseInt(durationRaw, 10);
      if (duration !== null && (isNaN(duration) || duration < 1)) {
        throw new Error('Preferred duration must be at least 1 day.');
      }
      await savePreferences({
        preferred_duration: duration,
        travel_style: document.getElementById('travel_style').value || null,
        preferred_travel_pace: document.getElementById('preferred_travel_pace').value || null
      }, 'Trip preferences saved successfully.');
    });
  });

  document.getElementById('interestsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    withSubmitLoading(e.target, async function () {
      const payload = {};
      const extras = [];
      document.querySelectorAll('#interestsForm .tm-interest-chip[data-interest]').forEach(chip => {
        const value = chip.dataset.interest;
        if (SCORE_BY_CHIP[value]) {
          payload[SCORE_BY_CHIP[value]] = isChipChecked(chip) ? 85 : 20;
        } else if (isChipChecked(chip)) {
          extras.push(value);
        }
      });
      await savePreferences(payload, 'Travel interests saved. The AI will use these for your recommendations.');
      writeLocal('prefExtraInterests:' + userKey(), extras);
    });
  });

  document.getElementById('categoriesForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    withSubmitLoading(e.target, async function () {
      await savePreferences({
        preferred_travel_types: checkedValues(e.target, 'preferred_travel_types'),
        preferred_destinations: checkedValues(e.target, 'preferred_destinations'),
        preferred_activities: checkedValues(e.target, 'preferred_activities')
      }, 'Category preferences saved successfully.');
    });
  });

  document.getElementById('additionalForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    withSubmitLoading(e.target, async function () {
      await savePreferences({
        accommodation_preference: document.getElementById('accommodation_preference').value || null,
        dietary_preference: document.getElementById('dietary_preference').value || null,
        preferred_trip_duration: document.getElementById('preferred_trip_duration').value.trim() || null,
        additional_requirements: document.getElementById('additional_requirements').value.trim() || null
      }, 'Additional details saved successfully.');
    });
  });

  document.getElementById('notificationsForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    writeLocal('prefNotifications:' + userKey(), collectToggles('notificationsForm'));
    showAlert('Notification preferences saved.');
  });

  document.getElementById('privacyForm').addEventListener('submit', function (e) {
    e.preventDefault();
    hideAlert();
    writeLocal('prefPrivacy:' + userKey(), collectToggles('privacyForm'));
    showAlert('Privacy settings saved.');
  });

  const downloadBtn = document.getElementById('downloadDataBtn');
  if (downloadBtn) {
    downloadBtn.addEventListener('click', function () {
      const data = {
        exportedAt: new Date().toISOString(),
        profile: currentUser,
        preferences: currentPrefs,
        notifications: readLocal('prefNotifications:' + userKey(), {}),
        privacy: readLocal('prefPrivacy:' + userKey(), {}),
        extraInterests: readLocal('prefExtraInterests:' + userKey(), [])
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'travelmind-my-data.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showAlert('Your data download has started.');
    });
  }

  const deleteBtn = document.getElementById('deleteAccountBtn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', async function () {
      if (!confirm('Delete your TravelMind account permanently? This cannot be undone.')) return;
      try {
        const response = await Auth.apiRequest('/auth/me', { method: 'DELETE' });
        if (!response.success) {
          throw new Error(response.message || 'Failed to delete account');
        }
        Auth.logout();
      } catch (error) {
        showAlert(error.message || 'Failed to delete account. Please try again.', 'danger');
      }
    });
  }

  (async function loadInitialData() {
    try {
      const me = await Auth.apiRequest('/auth/me', { method: 'GET' });
      const user = me && me.data ? (me.data.user || me.data) : null;
      if (user && typeof user === 'object') {
        currentUser = user;
        setFieldValue('name', user.name);
        setFieldValue('email', user.email);
        setFieldValue('phone', user.phone);
      }
    } catch (_) {}

    try {
      const response = await Auth.apiRequest('/preferences', { method: 'GET' });
      if (response.success && response.data) {
        populatePreferences(response.data);
      }
    } catch (_) {}
  })();
});
