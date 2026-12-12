document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;

  const user = Auth.getCurrentUser();
  if (user) {
    document.getElementById('userDisplayName').textContent = user.name?.split(' ')[0] || 'Traveler';
    const initialsEl = document.getElementById('userInitials');
    if (initialsEl) {
      const initials = (user.name || 'Traveler')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('') || 'T';
      initialsEl.textContent = initials;
    }
    const el = document.getElementById('tmUserName');
    if (el) el.textContent = user.name || 'User';
  }

  document.getElementById('tmLogoutBtn')?.addEventListener('click', (e) => {
    e.preventDefault();
    Auth.logout();
  });

  document.getElementById('clearActivityBtn')?.addEventListener('click', clearRecentActivity);

  loadDashboardStats();
  loadRecentActivity();
});

function escapeText(value) {
  const div = document.createElement('div');
  div.textContent = value === null || value === undefined ? '' : String(value);
  return div.innerHTML;
}

function setStat(id, value) {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
}

async function loadDashboardStats() {
  const [bookingsResult, recommendationsResult, itinerariesResult] = await Promise.allSettled([
    Auth.apiRequest('/bookings'),
    Auth.apiRequest('/recommendations'),
    Auth.apiRequest('/itineraries?limit=1')
  ]);

  if (bookingsResult.status === 'fulfilled') {
    const bookings = bookingsResult.value.data || [];
    setStat('statTrips', bookings.filter(b => b.status === 'CONFIRMED' || b.status === 'PENDING').length);
    setStat('statDestinations', new Set(bookings.map(b => b.destination_id).filter(Boolean)).size);
  } else {
    console.error('Failed to load booking stats:', bookingsResult.reason);
  }

  if (recommendationsResult.status === 'fulfilled') {
    const recommendations = recommendationsResult.value.data || [];
    setStat('statRecommendations', Array.isArray(recommendations) ? recommendations.length : 0);
  }

  if (itinerariesResult.status === 'fulfilled') {
    const pagination = itinerariesResult.value.pagination;
    const itineraries = itinerariesResult.value.data || [];
    setStat('statItineraries', pagination && typeof pagination.total === 'number' ? pagination.total : itineraries.length);
  }
}

async function loadRecentActivity() {
  try {
    const data = await Auth.apiRequest('/bookings');
    const bookings = data.data || [];
    const container = document.getElementById('recentActivity');
    if (!container) return;

    if (bookings.length === 0) {
      container.innerHTML = `
        <li class="tm-empty-state">
          <div class="tm-empty-icon"><i class="fas fa-compass"></i></div>
          <h4>No recent activity yet</h4>
          <p>Start planning your first trip to see recent activity here.</p>
          <div class="d-flex flex-column gap-2 align-items-center">
            <a href="/ai-planner.html" class="tm-btn tm-btn--primary w-auto"><i class="fas fa-magic me-1"></i> Plan Your First Trip</a>
            <a href="/destinations.html" class="tm-btn tm-btn--outline w-auto"><i class="fas fa-map-marker-alt me-1"></i> Explore Destinations</a>
          </div>
        </li>
      `;
      return;
    }

    const statusMeta = {
      CONFIRMED: { icon: 'fa-check', pill: 'confirmed' },
      PENDING: { icon: 'fa-clock', pill: 'pending' },
      CANCELLED: { icon: 'fa-times', pill: 'cancelled' }
    };

    const recent = bookings.slice(0, 5);
    container.innerHTML = recent.map(booking => {
      const status = String(booking.status || '').toUpperCase();
      const meta = statusMeta[status] || { icon: 'fa-ticket-alt', pill: 'other' };
      const title = booking.package_name || booking.destination_name || booking.destination?.name || `Booking ${booking.booking_id || ''}`;
      const date = booking.created_at
        ? new Date(booking.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
        : '';
      return `
        <li class="tm-activity-item">
          <div class="tm-activity-icon tm-activity-icon--booking">
            <i class="fas ${meta.icon}"></i>
          </div>
          <div class="tm-activity-content">
            <p class="tm-activity-title">${escapeText(title)}</p>
            <div class="tm-activity-meta">
              ${booking.booking_id ? `<span><i class="fas fa-hashtag me-1"></i>${escapeText(booking.booking_id)}</span>` : ''}
              ${date ? `<span class="tm-activity-time"><i class="fas fa-calendar-days me-1"></i>${date}</span>` : ''}
              ${status ? `<span class="tm-activity-status tm-activity-status--${meta.pill}">${escapeText(status)}</span>` : ''}
            </div>
          </div>
        </li>
      `;
    }).join('');
  } catch (error) {
    console.error('Failed to load activity:', error);
  }
}

async function clearRecentActivity() {
  const btn = document.getElementById('clearActivityBtn');
  if (!btn) return;

  if (!confirm('Are you sure you want to clear all recent activity? This will permanently delete all your booking history.')) {
    return;
  }

  btn.disabled = true;
  btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Clearing...';

  try {
    const data = await Auth.apiRequest('/bookings/clear-all', { method: 'DELETE' });

    if (data.success) {
      loadRecentActivity();
      loadDashboardStats();
    } else {
      alert(data.message || 'Failed to clear activity');
    }
  } catch (error) {
    console.error('Failed to clear activity:', error);
    alert(error.message || 'Failed to clear activity');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-trash-alt me-1"></i> Clear';
  }
}
