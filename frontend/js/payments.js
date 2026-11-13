let packages = [];
let selectedPackage = null;

const METHOD_LABELS = {
  card: 'Credit / Debit Card',
  upi: 'UPI',
  netbanking: 'Net Banking'
};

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

function getSelectedMethod() {
  const checked = document.querySelector('input[name="payment_method"]:checked');
  return checked ? checked.value : 'card';
}

function updateOrderSummary() {
  const summary = document.getElementById('orderSummary');

  if (!selectedPackage) {
    summary.innerHTML = '<p class="text-muted mb-0">Select a package to see the estimate</p>';
    return;
  }

  const travelers = Math.max(1, parseInt(document.getElementById('travelers').value, 10) || 1);
  const total = selectedPackage.price * travelers;

  summary.innerHTML = `
    <div class="order-line">
      <span class="text-muted">Package</span>
      <strong>${escapeHtml(selectedPackage.name)}</strong>
    </div>
    <div class="order-line">
      <span class="text-muted">Price per person</span>
      <strong>${formatCurrency(selectedPackage.price)}</strong>
    </div>
    <div class="order-line">
      <span class="text-muted">Travelers</span>
      <strong>${travelers}</strong>
    </div>
    <div class="order-line">
      <span class="text-muted">Payment method</span>
      <strong>${METHOD_LABELS[getSelectedMethod()] || '-'}</strong>
    </div>
    <hr>
    <div class="order-total">
      <span>Total</span>
      <span>${formatCurrency(total)}</span>
    </div>
  `;
}

function populatePackages(preselectedId) {
  const select = document.getElementById('packageSelect');

  if (packages.length === 0) {
    select.innerHTML = '<option value="">No packages available</option>';
    return;
  }

  select.innerHTML = packages.map(pkg => `
    <option value="${pkg.id}" data-price="${pkg.price_per_person}" data-max="${pkg.max_travelers}">
      ${escapeHtml(pkg.name)} - ${formatCurrency(pkg.price_per_person)}/person
    </option>
  `).join('');

  if (preselectedId) {
    const exists = packages.some(pkg => String(pkg.id) === String(preselectedId));
    if (exists) select.value = String(preselectedId);
  }

  select.addEventListener('change', () => {
    const option = select.options[select.selectedIndex];
    const pkg = packages.find(p => String(p.id) === select.value);
    selectedPackage = pkg ? {
      id: pkg.id,
      name: pkg.name,
      price: parseFloat(pkg.price_per_person),
      maxTravelers: parseInt(pkg.max_travelers, 10) || 20
    } : null;
    updateOrderSummary();
  });

  select.dispatchEvent(new Event('change'));
}

async function loadPackages() {
  const select = document.getElementById('packageSelect');
  const params = new URLSearchParams(window.location.search);
  const preselectedId = params.get('package_id');

  try {
    const response = await Auth.apiRequest('/packages?limit=50&sort=price_asc');
    packages = response.data || [];
    populatePackages(preselectedId);
  } catch (error) {
    select.innerHTML = '<option value="">Failed to load packages</option>';
    showError(error.message || 'Failed to load packages');
  }
}

function toggleMethodFields() {
  const method = getSelectedMethod();
  document.getElementById('cardFields').style.display = method === 'card' ? 'block' : 'none';
  document.getElementById('upiFields').style.display = method === 'upi' ? 'block' : 'none';
  document.getElementById('netbankingFields').style.display = method === 'netbanking' ? 'block' : 'none';
  updateOrderSummary();
}

function showError(message) {
  const errorDiv = document.getElementById('paymentError');
  errorDiv.textContent = message;
  errorDiv.classList.remove('d-none');
}

function clearError() {
  document.getElementById('paymentError').classList.add('d-none');
}

function validatePaymentForm() {
  const packageSelect = document.getElementById('packageSelect');
  if (!packageSelect.value) return 'Please select a package';

  const travelDate = document.getElementById('travel_date').value;
  if (!travelDate) return 'Please select a travel date';

  const today = new Date().toISOString().split('T')[0];
  if (travelDate < today) return 'Travel date must be today or later';

  const travelers = parseInt(document.getElementById('travelers').value, 10);
  if (!travelers || travelers < 1 || travelers > 20) return 'Travelers must be between 1 and 20';
  if (selectedPackage && travelers > selectedPackage.maxTravelers) {
    return `This package supports up to ${selectedPackage.maxTravelers} travelers`;
  }

  const payerName = document.getElementById('payer_name').value.trim();
  if (payerName.length < 2) return 'Please enter your full name';

  const payerPhone = document.getElementById('payer_phone').value.trim();
  if (!/^[0-9]{10,15}$/.test(payerPhone)) return 'Please enter a valid phone number (10-15 digits)';

  const payerEmail = document.getElementById('payer_email').value.trim();
  if (payerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payerEmail)) return 'Please enter a valid email';

  const method = getSelectedMethod();

  if (method === 'card') {
    const cardNumber = document.getElementById('card_number').value.replace(/\s/g, '');
    if (!/^[0-9]{15,19}$/.test(cardNumber)) return 'Please enter a valid card number';
    if (!/^(0[1-9]|1[0-2])\/[0-9]{2}$/.test(document.getElementById('card_expiry').value.trim())) {
      return 'Please enter a valid expiry date (MM/YY)';
    }
    if (!/^[0-9]{3,4}$/.test(document.getElementById('card_cvv').value.trim())) return 'Please enter a valid CVV';
  } else if (method === 'upi') {
    if (!/^[a-zA-Z0-9.\-_]{2,}@[a-zA-Z]{2,}$/.test(document.getElementById('upi_id').value.trim())) {
      return 'Please enter a valid UPI ID (e.g. name@bank)';
    }
  } else if (method === 'netbanking') {
    if (!document.getElementById('bank_name').value) return 'Please select your bank';
  }

  return null;
}

async function handlePaymentSubmit(e) {
  e.preventDefault();
  clearError();

  const validationError = validatePaymentForm();
  if (validationError) {
    showError(validationError);
    return;
  }

  const payBtn = document.getElementById('payBtn');
  payBtn.disabled = true;
  payBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Processing...';

  try {
    const travelDate = document.getElementById('travel_date').value;
    const travelers = parseInt(document.getElementById('travelers').value, 10);
    const specialRequests = document.getElementById('special_requests').value.trim();
    const payerName = document.getElementById('payer_name').value.trim();
    const payerPhone = document.getElementById('payer_phone').value.trim();
    const payerEmail = document.getElementById('payer_email').value.trim();
    const payerAddress = document.getElementById('payer_address').value.trim();
    const method = getSelectedMethod();

    const bookingPayload = {
      package_id: parseInt(document.getElementById('packageSelect').value, 10),
      travel_date: travelDate,
      travelers
    };
    if (specialRequests) bookingPayload.special_requests = specialRequests;

    const bookingResponse = await Auth.apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingPayload)
    });

    if (!bookingResponse.success || !bookingResponse.data) {
      throw new Error(bookingResponse.message || 'Failed to create booking');
    }

    const paymentPayload = {
      booking_id: bookingResponse.data.id,
      payment_method: method,
      payer_name: payerName,
      payer_phone: payerPhone,
      payer_email: payerEmail || undefined,
      address: payerAddress || undefined
    };

    const paymentResponse = await Auth.apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(paymentPayload)
    });

    if (!paymentResponse.success || !paymentResponse.data) {
      throw new Error(paymentResponse.message || 'Payment failed');
    }

    showPaymentSuccess(paymentResponse.data);
  } catch (error) {
    showError(error.message || 'Payment failed. Please try again.');
  } finally {
    payBtn.disabled = false;
    payBtn.innerHTML = '<i class="fas fa-lock me-2"></i>Pay Now';
  }
}

function showPaymentSuccess(payment) {
  document.getElementById('paymentBookingId').textContent = payment.booking_id;
  document.getElementById('paymentAmount').textContent = formatCurrency(payment.amount);
  document.getElementById('paymentMethodLabel').textContent = METHOD_LABELS[payment.payment_method] || payment.payment_method;
  document.getElementById('paymentTxnId').textContent = payment.transaction_id;

  document.getElementById('paymentFormWrap').style.display = 'none';
  document.getElementById('paymentResult').style.display = 'block';
  document.getElementById('paymentResult').scrollIntoView({ behavior: 'smooth' });
}

function initAuthUI() {
  const token = localStorage.getItem('token');
  const navLogin = document.getElementById('navLogin');
  const navRegister = document.getElementById('navRegister');
  const navDashboard = document.getElementById('navDashboard');
  const tmNavLoginItem = document.getElementById('tmNavLoginItem');
  const tmNavRegisterItem = document.getElementById('tmNavRegisterItem');
  const tmNavDashboardItem = document.getElementById('tmNavDashboardItem');
  const tmUserMenu = document.getElementById('tmUserMenu');
  const tmUserBtn = document.getElementById('tmUserBtn');
  const tmUserName = document.getElementById('tmUserName');
  const tmUserDropdown = document.getElementById('tmUserDropdown');
  const tmLogoutBtn = document.getElementById('tmLogoutBtn');

  if (token) {
    if (navLogin) navLogin.style.display = 'none';
    if (navRegister) navRegister.style.display = 'none';
    if (navDashboard) navDashboard.style.display = 'flex';
    if (tmNavLoginItem) tmNavLoginItem.style.display = 'none';
    if (tmNavRegisterItem) tmNavRegisterItem.style.display = 'none';
    if (tmNavDashboardItem) tmNavDashboardItem.style.display = 'flex';
    if (tmUserMenu) tmUserMenu.style.display = 'block';
    const user = Auth.getCurrentUser();
    if (user && tmUserName) tmUserName.textContent = user.name?.split(' ')[0] || 'User';
  }

  if (tmLogoutBtn) {
    tmLogoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      Auth.logout();
    });
  }

  if (tmUserBtn && tmUserDropdown) {
    tmUserBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      tmUserDropdown.classList.toggle('show');
    });
    document.addEventListener('click', () => {
      tmUserDropdown.classList.remove('show');
    });
  }
}

function initNavToggle() {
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
}

document.addEventListener('DOMContentLoaded', async () => {
  if (!Auth.requireAuth()) return;

  initAuthUI();
  initNavToggle();

  const user = Auth.getCurrentUser();
  if (user) {
    const nameEl = document.getElementById('payer_name');
    const emailEl = document.getElementById('payer_email');
    if (nameEl && user.name) nameEl.value = user.name;
    if (emailEl && user.email) emailEl.value = user.email;
  }

  const today = new Date().toISOString().split('T')[0];
  const travelDate = document.getElementById('travel_date');
  travelDate.min = today;
  travelDate.value = today;

  document.querySelectorAll('input[name="payment_method"]').forEach(radio => {
    radio.addEventListener('change', toggleMethodFields);
  });

  const travelers = document.getElementById('travelers');
  travelers.addEventListener('input', updateOrderSummary);
  travelers.addEventListener('change', updateOrderSummary);

  document.getElementById('paymentForm').addEventListener('submit', handlePaymentSubmit);

  await loadPackages();
  toggleMethodFields();
});