document.addEventListener('DOMContentLoaded', () => {
  if (!Auth.requireAuth()) return;

  const INTERESTS = [
    { label: 'Adventure', icon: 'fa-mountain-sun' },
    { label: 'Nature', icon: 'fa-tree' },
    { label: 'Beach', icon: 'fa-umbrella-beach' },
    { label: 'Historical Places', icon: 'fa-landmark' },
    { label: 'Cultural Tourism', icon: 'fa-masks-theater' },
    { label: 'Religious Tourism', icon: 'fa-place-of-worship' },
    { label: 'Wildlife', icon: 'fa-paw' },
    { label: 'Hill Stations', icon: 'fa-mountain' }
  ];
  const TOGGLE_IDS = ['notifyBooking', 'notifyPayment', 'notifyReminders', 'notifyPromo', 'notifyAI'];

  let currentUser = null;
  let avatarDataUrl = null;

  function escapeText(value) {
    const div = document.createElement('div');
    div.textContent = value === null || value === undefined ? '' : String(value);
    return div.innerHTML;
  }

  function initialsOf(name) {
    return (name || 'Traveler')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part.charAt(0).toUpperCase())
      .join('') || 'T';
  }

  function formatMemberSince(value) {
    if (!value) return 'New traveler';
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'New traveler';
    return `Joined ${date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }

  function showAlert(kind, message) {
    const alert = document.getElementById('profileAlert');
    if (!alert) return;
    alert.className = `tm-profile-alert tm-profile-alert--${kind}`;
    alert.textContent = message;
    alert.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  function showError(message) {
    const errorDiv = document.getElementById('profileError');
    if (!errorDiv) return;
    errorDiv.textContent = message;
    errorDiv.style.display = 'block';
  }

  function switchPanel(name) {
    document.querySelectorAll('.tm-profile-nav-link').forEach(link => {
      link.classList.toggle('active', link.dataset.panel === name);
    });
    document.querySelectorAll('.tm-profile-panel').forEach(panel => {
      panel.classList.toggle('active', panel.id === `panel-${name}`);
    });
    const content = document.querySelector('.tm-profile-content');
    if (content && window.innerWidth < 992) {
      content.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function applyUser(user) {
    currentUser = user;
    const name = user.name || 'Traveler';
    const initials = initialsOf(name);

    document.getElementById('profileHeroName').textContent = name;
    document.getElementById('profileEmail').textContent = user.email || 'Not provided';
    document.getElementById('profileMemberSince').textContent = formatMemberSince(user.created_at);
    document.getElementById('profileRoleBadge').textContent = (user.role || 'USER').toUpperCase();
    document.getElementById('profileAvatar').textContent = initials;

    document.getElementById('name').value = name;
    document.getElementById('email').value = user.email || '';
    document.getElementById('phone').value = user.phone || '';

    const avatarInitial = document.getElementById('avatarInitial');
    if (avatarInitial && !avatarDataUrl) avatarInitial.textContent = initials;

    localStorage.setItem('user', JSON.stringify(user));
  }

  async function loadProfile() {
    const loading = document.getElementById('profileLoading');
    try {
      const result = await Auth.apiRequest('/auth/me');
      const user = result.data?.user || Auth.getCurrentUser();
      if (!user) throw new Error('Profile not found');
      applyUser(user);
    } catch (error) {
      console.error('Failed to load profile:', error);
      showError(error.message || 'Failed to load profile. Please refresh the page.');
    } finally {
      if (loading) loading.style.display = 'none';
    }
  }

  async function loadStatsAndActivity() {
    let bookings = [];
    try {
      const data = await Auth.apiRequest('/bookings');
      bookings = data.data || [];
    } catch (error) {
      console.error('Failed to load bookings for profile:', error);
    }

    renderActivity(bookings);
  }

  function renderActivity(bookings) {
    const container = document.getElementById('activityList');
    if (!container) return;

    if (!bookings.length) {
      container.innerHTML = `
        <div class="tm-profile-empty">
          <i class="fas fa-compass"></i>
          <p>No activity yet. Your bookings and trips will appear here.</p>
        </div>`;
      return;
    }

    const pillClass = { CONFIRMED: 'tm-activity-status--confirmed', CANCELLED: 'tm-activity-status--cancelled' };
    container.innerHTML = bookings.slice(0, 8).map(booking => {
      const status = String(booking.status || '').toUpperCase();
      const title = booking.package_name || booking.destination_name || booking.destination?.name || `Booking ${booking.booking_id || ''}`;
      const date = booking.created_at
        ? new Date(booking.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';
      return `
        <div class="tm-activity-item">
          <div class="tm-activity-icon"><i class="fas fa-ticket-alt"></i></div>
          <div class="tm-activity-content">
            <p class="tm-activity-title">${escapeText(title)}</p>
            <div class="tm-activity-meta">
              ${booking.booking_id ? `<span><i class="fas fa-hashtag me-1"></i>${escapeText(booking.booking_id)}</span>` : ''}
              ${date ? `<span><i class="fas fa-calendar-days me-1"></i>${date}</span>` : ''}
              ${status ? `<span class="tm-activity-status ${pillClass[status] || ''}">${escapeText(status)}</span>` : ''}
            </div>
          </div>
        </div>`;
    }).join('');
  }

  function renderInterests(selected) {
    const grid = document.getElementById('interestsGrid');
    if (!grid) return;
    const chosen = new Set((selected || []).map(v => String(v).toLowerCase()));
    grid.innerHTML = INTERESTS.map(interest => `
      <button type="button" class="tm-interest-chip ${chosen.has(interest.label.toLowerCase()) ? 'selected' : ''}" data-interest="${escapeText(interest.label)}" aria-pressed="${chosen.has(interest.label.toLowerCase())}">
        <i class="fas ${interest.icon}"></i>${escapeText(interest.label)}
      </button>`).join('');
    grid.querySelectorAll('.tm-interest-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        const isSelected = chip.classList.toggle('selected');
        chip.setAttribute('aria-pressed', String(isSelected));
      });
    });
  }

  function selectedInterests() {
    return [...document.querySelectorAll('.tm-interest-chip.selected')].map(chip => chip.dataset.interest);
  }

  function notificationKey() {
    return `tmNotifications:${currentUser?.id || 'guest'}`;
  }

  function restoreNotifications() {
    try {
      const saved = JSON.parse(localStorage.getItem(notificationKey()) || 'null');
      if (!saved) return;
      TOGGLE_IDS.forEach(id => {
        const el = document.getElementById(id);
        if (el && typeof saved[id] === 'boolean') el.checked = saved[id];
      });
    } catch (_) { /* ignore malformed storage */ }
  }

  async function loadPreferences() {
    renderInterests([]);
    restoreNotifications();
    try {
      const data = await Auth.apiRequest('/preferences');
      const prefs = data.data || {};
      const types = Array.isArray(prefs.preferred_travel_types) ? prefs.preferred_travel_types : [];
      renderInterests(types);
    } catch (error) {
      console.error('Failed to load preferences:', error);
    }
  }

  async function handleProfileSave(event) {
    event.preventDefault();
    const btn = document.getElementById('saveProfileBtn');
    const spinner = document.getElementById('saveProfileSpinner');
    const btnText = btn?.querySelector('.btn-text');

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();

    if (name.length < 2) return showAlert('error', 'Please enter your full name (at least 2 characters).');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showAlert('error', 'Please enter a valid email address.');

    btn.disabled = true;
    if (spinner) spinner.classList.remove('d-none');
    if (btnText) btnText.style.visibility = 'hidden';

    try {
      const data = await Auth.apiRequest('/auth/me', {
        method: 'PUT',
        body: JSON.stringify({ name, email, phone: phone || null })
      });
      if (data.data?.user) applyUser(data.data.user);
      showAlert('success', 'Profile updated successfully.');
    } catch (error) {
      showAlert('error', error.message || 'Failed to update profile. Please try again.');
    } finally {
      btn.disabled = false;
      if (spinner) spinner.classList.add('d-none');
      if (btnText) btnText.style.visibility = '';
    }
  }

  async function handlePreferencesSave(event) {
    event.preventDefault();
    const toggles = {};
    TOGGLE_IDS.forEach(id => { toggles[id] = !!document.getElementById(id)?.checked; });

    try {
      await Auth.apiRequest('/preferences', {
        method: 'POST',
        body: JSON.stringify({ preferred_travel_types: selectedInterests() })
      });
      localStorage.setItem(notificationKey(), JSON.stringify(toggles));
      showAlert('success', 'Preferences updated successfully.');
    } catch (error) {
      showAlert('error', error.message || 'Failed to save preferences. Please try again.');
    }
  }

  function updatePasswordStrength() {
    const input = document.getElementById('newPassword');
    const box = document.getElementById('passwordStrength');
    const label = box?.querySelector('.tm-password-strength-label');
    if (!input || !box || !label) return;

    const value = input.value;
    if (!value) {
      box.classList.remove('has-value', 'is-medium', 'is-strong');
      label.textContent = '';
      return;
    }

    let score = 0;
    if (value.length >= 6) score += 2;
    if (value.length >= 10) score += 1;
    if (/[A-Z]/.test(value) && /[a-z]/.test(value)) score += 1;
    if (/\d/.test(value)) score += 1;
    if (/[^A-Za-z0-9]/.test(value)) score += 1;

    box.classList.add('has-value');
    box.classList.toggle('is-medium', score >= 3 && score < 5);
    box.classList.toggle('is-strong', score >= 5);
    label.textContent = score >= 5 ? 'Strong' : score >= 3 ? 'Medium' : 'Weak';
  }

  async function handleSecuritySave(event) {
    event.preventDefault();
    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!currentPassword && !newPassword && !confirmPassword) {
      return showAlert('error', 'Enter your current password and a new password to change it.');
    }
    if (!currentPassword) return showAlert('error', 'Please enter your current password.');
    if (newPassword.length < 6) return showAlert('error', 'New password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return showAlert('error', 'New password and confirmation do not match.');

    try {
      await Auth.apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword, newPassword })
      });
      document.getElementById('securityForm').reset();
      updatePasswordStrength();
      showAlert('success', 'Password changed successfully.');
    } catch (error) {
      showAlert('error', error.message || 'Failed to change password. Please try again.');
    }
  }

  function handleAvatarChange(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) return showAlert('error', 'Please choose an image file for your photo.');
    if (file.size > 5 * 1024 * 1024) return showAlert('error', 'Photo must be smaller than 5 MB.');

    const reader = new FileReader();
    reader.onload = () => {
      avatarDataUrl = reader.result;
      const img = document.getElementById('avatarImg');
      const initial = document.getElementById('avatarInitial');
      img.src = avatarDataUrl;
      img.style.display = 'block';
      if (initial) initial.style.display = 'none';
    };
    reader.readAsDataURL(file);
  }

  function removeAvatar() {
    avatarDataUrl = null;
    const img = document.getElementById('avatarImg');
    const initial = document.getElementById('avatarInitial');
    const input = document.getElementById('avatarInput');
    if (img) { img.removeAttribute('src'); img.style.display = 'none'; }
    if (initial) { initial.style.display = ''; initial.textContent = initialsOf(currentUser?.name); }
    if (input) input.value = '';
  }

  async function downloadMyData() {
    const btn = document.getElementById('downloadDataBtn');
    if (btn) btn.disabled = true;
    try {
      const [me, bookings, preferences] = await Promise.allSettled([
        Auth.apiRequest('/auth/me'),
        Auth.apiRequest('/bookings'),
        Auth.apiRequest('/preferences')
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        profile: me.status === 'fulfilled' ? me.value.data?.user : null,
        bookings: bookings.status === 'fulfilled' ? bookings.value.data : [],
        preferences: preferences.status === 'fulfilled' ? preferences.value.data : null
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'travelmind-my-data.json';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showAlert('success', 'Your data file has been downloaded.');
    } catch (error) {
      showAlert('error', 'Failed to prepare your data download. Please try again.');
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  async function deleteAccount() {
    if (!confirm('Are you sure you want to delete your account? This permanently removes your bookings, itineraries and preferences and cannot be undone.')) return;
    if (!confirm('Please confirm again: delete your TravelMind AI account permanently?')) return;

    const btn = document.getElementById('deleteAccountBtn');
    if (btn) btn.disabled = true;
    try {
      await Auth.apiRequest('/auth/me', { method: 'DELETE' });
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login.html';
    } catch (error) {
      showAlert('error', error.message || 'Failed to delete account. Please try again.');
      if (btn) btn.disabled = false;
    }
  }

  // Panel navigation
  document.querySelectorAll('.tm-profile-nav-link').forEach(link => {
    link.addEventListener('click', event => {
      event.preventDefault();
      switchPanel(link.dataset.panel);
    });
  });
  document.querySelectorAll('[data-panel-switch]').forEach(button => {
    button.addEventListener('click', () => switchPanel(button.dataset.panelSwitch));
  });

  // Forms + avatar + panels
  document.getElementById('profileForm')?.addEventListener('submit', handleProfileSave);
  document.getElementById('preferencesForm')?.addEventListener('submit', handlePreferencesSave);
  document.getElementById('securityForm')?.addEventListener('submit', handleSecuritySave);
  document.getElementById('newPassword')?.addEventListener('input', updatePasswordStrength);
  document.getElementById('avatarInput')?.addEventListener('change', handleAvatarChange);
  document.getElementById('removeAvatarBtn')?.addEventListener('click', removeAvatar);
  document.getElementById('downloadDataBtn')?.addEventListener('click', downloadMyData);
  document.getElementById('logoutBtn')?.addEventListener('click', () => Auth.logout());
  document.getElementById('deleteAccountBtn')?.addEventListener('click', deleteAccount);
  document.getElementById('enable2FABtn')?.addEventListener('click', () => {
    showAlert('error', 'Two-factor authentication is not available yet. Keep your password strong and private.');
  });
  document.getElementById('revokeSessionsBtn')?.addEventListener('click', () => {
    showAlert('error', 'Session revocation is not available yet. Sign out on other devices to end those sessions.');
  });

  loadProfile();
  loadStatsAndActivity();
  loadPreferences();
});
