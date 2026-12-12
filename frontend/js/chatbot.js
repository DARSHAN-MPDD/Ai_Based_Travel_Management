function escapeHtml(text) {
  if (text === null || text === undefined) return '';
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

function escapeAttr(text) {
  return escapeHtml(text).replace(/"/g, '&quot;');
}

function scrollChatToBottom() {
  const scroller = document.getElementById('chatContainer');
  if (scroller) scroller.scrollTop = scroller.scrollHeight;
}

function formatDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
}

function formatCurrency(amount) {
  if (amount === null || amount === undefined || isNaN(amount)) return 'N/A';
  return '₹' + parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

let sessionId = null;
let isSending = false;

document.addEventListener('DOMContentLoaded', function() {
  updateAuthUI();
  loadSessionId();

  document.getElementById('messageInput').addEventListener('keydown', handleKeyDown);
  document.getElementById('messageInput').addEventListener('input', updateCharCount);
  document.getElementById('chatForm').addEventListener('submit', handleSendMessage);
  document.getElementById('clearChatBtn').addEventListener('click', clearChat);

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
});

function updateAuthUI() {
  const token = localStorage.getItem('token');
  const user = Auth.getCurrentUser();
  const navLogin = document.getElementById('navLogin');
  const navRegister = document.getElementById('navRegister');
  const tmNavLoginItem = document.getElementById('tmNavLoginItem');
  const tmNavRegisterItem = document.getElementById('tmNavRegisterItem');
  const tmUserMenu = document.getElementById('tmUserMenu');
  const tmUserName = document.getElementById('tmUserName');

  if (token) {
    if (user) {
      if (tmUserName) tmUserName.textContent = user.name || 'User';
    }
    if (navLogin) navLogin.style.display = 'none';
    if (navRegister) navRegister.style.display = 'none';
    if (tmNavLoginItem) tmNavLoginItem.style.display = 'none';
    if (tmNavRegisterItem) tmNavRegisterItem.style.display = 'none';
    if (tmUserMenu) tmUserMenu.style.display = 'block';
  } else {
    if (navLogin) navLogin.style.display = 'inline-block';
    if (navRegister) navRegister.style.display = 'inline-block';
    if (tmNavLoginItem) tmNavLoginItem.style.display = 'flex';
    if (tmNavRegisterItem) tmNavRegisterItem.style.display = 'flex';
    if (tmUserMenu) tmUserMenu.style.display = 'none';
  }
}

function loadSessionId() {
  const stored = localStorage.getItem('chatbot_session_id');
  if (stored) {
    sessionId = stored;
  } else {
    sessionId = 'chat_session_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5);
    localStorage.setItem('chatbot_session_id', sessionId);
  }
}

function updateCharCount(e) {
  document.getElementById('charCount').textContent = e.target.value.length;
  const input = e.target;
  if (input && input.style) {
    input.style.height = 'auto';
    input.style.height = Math.min(input.scrollHeight, 150) + 'px';
  }
}

function handleKeyDown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    if (!isSending) {
      document.getElementById('chatForm').dispatchEvent(new Event('submit'));
    }
  }
}

window.sendSuggestedMessage = function(text) {
  if (isSending) return;
  const input = document.getElementById('messageInput');
  input.value = text;
  updateCharCount({ target: input });
  handleSendMessage({ preventDefault: () => {} });
};

async function handleSendMessage(e) {
  e.preventDefault();

  if (isSending) return;

  const input = document.getElementById('messageInput');
  const message = input.value.trim();

  if (!message) return;

  isSending = true;
  toggleSendButton(false);

  try {
    const token = localStorage.getItem('token');
    const headers = { 'Content-Type': 'application/json' };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    addMessage('user', message);

    document.getElementById('messageInput').value = '';
    document.getElementById('messageInput').style.height = 'auto';
    document.getElementById('charCount').textContent = '0';

    showTypingIndicator(true);

    const response = await fetch(`${API_BASE}/chatbot/message`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        message: message,
        session_id: sessionId
      })
    });

    const data = await response.json();

    showTypingIndicator(false);

    if (!response.ok) {
      throw new Error(data.message || 'Failed to send message');
    }

    const reply = data.data.reply || 'I\'m not sure how to respond to that.';
    const suggestions = data.data.suggestions || [];

    addMessage('bot', reply, {
      suggestions: suggestions,
      data: data.data.data || null
    });

    hideError();
  } catch (error) {
    showTypingIndicator(false);
    showError(error.message || 'Failed to send message');
  } finally {
    isSending = false;
    toggleSendButton(true);
  }
}

function addMessage(role, content, options = {}) {
  const container = document.getElementById('messagesContainer');
  const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const isUser = role === 'user';
  const sender = isUser ? 'You' : 'TravelMind AI';
  const icon = isUser ? '<i class="fas fa-user"></i>' : '<i class="fas fa-robot"></i>';

  let html = `
    <div class="tm-message tm-message--${isUser ? 'user' : 'bot'}">
      <div class="tm-message-avatar" aria-hidden="true">${icon}</div>
      <div class="tm-message-main">
        <span class="tm-message-sender">${sender}</span>
        <div class="tm-message-bubble">
          <p class="tm-message-text">${escapeHtml(content)}</p>
  `;

  if (options.data && (options.data.results || options.data.packages || options.data.destination || options.data.summary || options.data.itinerary)) {
    html += renderDataCards(options.data, role);
  }

  html += `
          <span class="tm-message-time">${time}</span>
        </div>
  `;

  if (!isUser && options.suggestions && options.suggestions.length > 0) {
    html += '<div class="tm-message-suggestions">';
    options.suggestions.forEach(s => {
      html += `<button type="button" class="tm-suggestion-chip" data-msg="${escapeAttr(s)}" onclick="sendSuggestedMessage(this.dataset.msg)">${escapeHtml(s)}</button>`;
    });
    html += '</div>';
  }

  html += `
      </div>
    </div>
  `;

  container.insertAdjacentHTML('beforeend', html);
  scrollChatToBottom();
}

function renderDataCards(data, role) {
  let html = '<div class="mt-3 data-cards">';

  if (data.destination) {
    const d = data.destination;
    // Prefer the local destination photo; fall back to the DB image_url
    // and then to a placeholder icon if both fail to load.
    const localImg = DestinationImages ? DestinationImages.getPrimaryImage(d.name) : '';
    const imgSrc = localImg || d.image_url;
    const image = imgSrc
      ? `<img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(d.name)}" class="destination-card-img" onerror="this.onerror=null;this.src='${escapeHtml(d.image_url || 'https://images.unsplash.com/photo-1526525108745-5f7e7a9c1f7e?w=400&q=80')}';this.onerror=function(){this.style.display='none';this.parentElement.innerHTML='<i class=\\'fas fa-image fa-2x text-muted\\'></i>';}">`
      : `<div class="destination-card-img-placeholder d-flex align-items-center justify-content-center"><i class="fas fa-image fa-2x text-muted"></i></div>`;
    html += `
      <div class="card destination-card mb-2">
        <div class="row g-0">
          <div class="col-4">${image}</div>
          <div class="col-8">
            <div class="card-body p-2">
              <h6 class="card-title mb-1">${escapeHtml(d.name)}</h6>
              <p class="card-text small text-muted mb-1">${escapeHtml(d.location || '')}</p>
              <p class="card-text small mb-0">${escapeHtml(d.category || '')}</p>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  const resultCard = (item) => {
    const isPackage = item.price_per_person !== undefined && item.price_per_person !== null;
    const title = escapeHtml(item.name || '');
    const subtitleParts = [];
    if (isPackage) {
      if (item.destination_name) subtitleParts.push(item.destination_name);
      if (item.destination_location && item.destination_location !== item.destination_name) subtitleParts.push(item.destination_location);
    } else if (item.location && item.location !== item.name) {
      subtitleParts.push(item.location);
    }
    const badge = isPackage
      ? `<span class="badge bg-info text-dark">${formatCurrency(item.price_per_person)}</span>`
      : `<span class="badge bg-primary">${escapeHtml(item.category || '')}</span>`;
    const metaParts = [];
    if (isPackage) {
      if (item.duration_days) metaParts.push(`${item.duration_days} days`);
    } else {
      if (item.estimated_budget) metaParts.push(escapeHtml(formatCurrency(item.estimated_budget)));
      if (item.recommended_duration) metaParts.push(`${item.recommended_duration} days`);
      if (item.match_score) metaParts.push(`Match ${item.match_score}%`);
    }
    const cost = metaParts.length
      ? `<div class="small text-muted">${metaParts.join(' &middot; ')}</div>`
      : '';

    const destName = item.destination_name || item.name || '';
    const localImg = DestinationImages ? DestinationImages.getPrimaryImage(destName) : '';
    const thumb = localImg
      ? `<img src="${escapeHtml(localImg)}" alt="" class="me-2 align-middle" style="width:48px;height:48px;object-fit:cover;border-radius:4px;" onerror="this.style.display='none';">`
      : '';

    return `
      <div class="col-12">
        <div class="card h-100 shadow-sm">
          <div class="card-body p-2">
            <div class="d-flex justify-content-between align-items-center">
              <div class="d-flex align-items-center">
                ${thumb}
                <div>
                  <h6 class="mb-0">${title}</h6>
                  ${subtitleParts.length ? `<p class="text-muted small mb-0">${escapeHtml(subtitleParts.join(', '))}</p>` : ''}
                </div>
              </div>
              ${badge}
            </div>
            ${cost}
          </div>
        </div>
      </div>
    `;
  };

  if (data.results && data.results.length > 0) {
    html += '<div class="row g-2">';
    data.results.slice(0, 5).forEach(item => { html += resultCard(item); });
    html += '</div>';
  }

  if (data.packages && data.packages.length > 0) {
    html += '<div class="row g-2 mt-1">';
    data.packages.slice(0, 5).forEach(item => { html += resultCard(item); });
    html += '</div>';
  }

  if (data.summary) {
    const s = data.summary;
    html += `
      <div class="card bg-light mb-2">
        <div class="card-body p-2 text-center">
          <h6 class="mb-1">Rating Summary</h6>
          <div class="d-flex align-items-center justify-content-center gap-2">
            <strong>${s.average_rating.toFixed(1)}</strong>
            <div class="text-warning">${renderStarsHtml(Math.round(s.average_rating))}</div>
            <span class="text-muted small">${s.total_reviews} review${s.total_reviews !== 1 ? 's' : ''}</span>
          </div>
        </div>
      </div>
    `;
  }

  if (data.itinerary) {
    const it = data.itinerary;
    html += `
      <div class="card itinerary-card mb-2">
        <div class="card-header bg-primary text-white py-1">
          <h6 class="mb-0">Itinerary Preview: ${escapeHtml(it.destination?.name || 'Destination')}</h6>
        </div>
        <div class="card-body p-2">
          <div class="small mb-1">Total cost: <strong>${formatCurrency(it.total_estimated_cost || 0)}</strong> | Budget: ${escapeHtml(it.budget_status || 'N/A')}</div>
          ${it.days && it.days.length > 0 ? `<div class="small text-muted">${escapeHtml(it.days[0].morning_activity || 'N/A')}</div>` : ''}
        </div>
      </div>
    `;
  }

  html += '</div>';
  return html;
}

function renderStarsHtml(rating) {
  let html = '';
  for (let i = 1; i <= 5; i++) {
    html += i <= rating ? '<i class="fas fa-star"></i>' : '<i class="far fa-star"></i>';
  }
  return html;
}

function showTypingIndicator(show) {
  const indicator = document.getElementById('typingIndicator');
  if (!indicator) return;
  indicator.classList.toggle('d-none', !show);
  indicator.style.display = show ? 'flex' : 'none';
  if (show) scrollChatToBottom();
}

function toggleSendButton(enabled) {
  const btn = document.getElementById('sendButton');
  const spinner = document.getElementById('sendSpinner');
  const text = btn ? btn.querySelector('.btn-text') : null;
  const icon = btn ? btn.querySelector('.send-icon') : null;

  if (btn) btn.disabled = !enabled;
  if (spinner) spinner.classList.toggle('d-none', enabled);
  if (text) text.style.display = enabled ? '' : 'none';
  if (icon) icon.style.display = enabled ? '' : 'none';
}

function showError(message) {
  const errorDiv = document.getElementById('errorAlert');
  const errorText = document.getElementById('errorMessage');
  errorText.textContent = message;
  errorDiv.classList.remove('d-none');

  setTimeout(() => {
    errorDiv.classList.add('d-none');
  }, 5000);
}

function hideError() {
  document.getElementById('errorAlert').classList.add('d-none');
}

function clearChat() {
  const container = document.getElementById('messagesContainer');
  container.innerHTML = '';

  const welcomeMsg = `
    <div class="tm-message tm-message--bot">
      <div class="tm-message-avatar" aria-hidden="true"><i class="fas fa-robot"></i></div>
      <div class="tm-message-main">
        <span class="tm-message-sender">TravelMind AI</span>
        <div class="tm-message-bubble">
          <p class="tm-message-text">Hi! I'm your AI Travel Assistant. I can help you find destinations, plan itineraries, check bookings, and more. How can I assist you today?</p>
          <span class="tm-message-time">Just now</span>
        </div>
      </div>
    </div>
  `;
  container.innerHTML = welcomeMsg;
  scrollChatToBottom();

  sessionId = 'chat_session_' + Date.now().toString(36) + '_' + Math.random().toString(36).substr(2, 5);
  localStorage.setItem('chatbot_session_id', sessionId);
}

document.addEventListener('DOMContentLoaded', function() {
  const style = document.createElement('style');
  style.textContent = `
    .star { cursor: pointer; font-size: 1.4rem; color: #ced4ca; transition: color 0.2s; }
    .star.fas { color: #ffc107; }
    .star:hover, .star:hover ~ .star { color: #fd7e14; }
    .rating-input .stars i.far:hover { color: #ffc107; }
  `;
  document.head.appendChild(style);
});
