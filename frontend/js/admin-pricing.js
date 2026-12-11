const API_BASE = '/api';

function formatInr(amount) {
  return '₹' + Number(amount || 0).toLocaleString('en-IN');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
}

const adminPricing = {
  packages: [],
  currentComponent: null,

  async init() {
    // Check auth
    const token = localStorage.getItem('token');
    if (!token) {
      window.location.href = 'login.html';
      return;
    }
    const user = Auth.getCurrentUser();
    if (!user || user.role !== 'admin') {
      window.location.href = 'login.html';
      return;
    }

    await this.loadPackages();
    this.setupHandlers();
  },

  async loadPackages() {
    try {
      const res = await fetch(`${API_BASE}/packages?limit=100`);
      const result = await res.json();
      this.packages = result.data || [];
      this.renderPackages();
    } catch (e) {
      console.error('Failed to load packages:', e);
    }
  },

  renderPackages() {
    const tbody = document.getElementById('packagesTableBody');
    tbody.innerHTML = this.packages.map(p => {
      const verified = p.pricing_verified ? '<span class="price-badge badge-verified">Verified</span>' : '<span class="price-badge badge-estimated">Estimated</span>';
      const price = p.base_price_per_person ? formatInr(p.base_price_per_person) : 'Not set';
      return `
        <tr>
          <td>#${p.id}</td>
          <td>${escapeHtml(p.name)}</td>
          <td>${escapeHtml(p.destination_name || '-')}</td>
          <td>${escapeHtml(p.category || '-')}</td>
          <td>${p.duration_days} days</td>
          <td>${price}</td>
          <td>${verified}</td>
          <td>
            <button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editPackage(${p.id})" title="View/Edit Pricing"><i class="fas fa-rupee-sign"></i></button>
          </td>
        </tr>`;
    }).join('');
  },

  async editPackage(packageId) {
    try {
      const res = await fetch(`${API_BASE}/pricing/packages/${packageId}/admin`);
      const result = await res.json();
      if (!result.success) throw new Error(result.message);

      const data = result.data;
      const pkg = this.packages.find(p => p.id === packageId);

      document.getElementById('editPackageId').value = packageId;
      document.getElementById('editCardTitle').textContent = 'Pricing: ' + escapeHtml(pkg.name);
      document.getElementById('editCard').style.display = 'block';

      // Load components into a breakdown view instead of single form
      this.renderComponentList(data);
      
      // Scroll to edit card
      document.getElementById('editCard').scrollIntoView({ behavior: 'smooth' });
    } catch (e) {
      alert('Failed to load pricing data: ' + e.message);
    }
  },

  renderComponentList(data) {
    // Create a detailed view of all pricing components
    const cardBody = document.querySelector('#editCard .card-body');
    
    // Build HTML for all components
    let html = `
      <form id="editPricingForm">
        <input type="hidden" id="editPackageId" value="${data.package_id}">
        
        <h6 class="mt-4 mb-3 border-bottom pb-2">Accommodation</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm">
            <thead><tr><th>Hotel</th><th>Category</th><th>Cost/Night</th><th>Nights</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${(data.accommodations || []).map(a => `
                <tr>
                  <td>${escapeHtml(a.hotel_name || 'N/A')}</td>
                  <td>${a.hotel_category}</td>
                  <td>${formatInr(a.cost_per_night)}</td>
                  <td>${a.nights}</td>
                  <td>${formatInr(a.total_cost)}</td>
                  <td><span class="price-badge ${a.is_verified ? 'badge-verified' : 'badge-estimated'}">${a.is_verified ? 'Verified' : 'Estimated'}</span></td>
                  <td><button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editAccommodation(${a.id})"><i class="fas fa-pencil-alt"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h6 class="mt-4 mb-3 border-bottom pb-2">Meal Costs</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm">
            <thead><tr><th>Meal</th><th>Included</th><th>Cost/Day</th><th>Days</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${(data.meals || []).map(m => `
                <tr>
                  <td>${m.meal_type}</td>
                  <td>${m.included_in_package ? 'Yes' : 'No'}</td>
                  <td>${formatInr(m.cost_per_person_per_day)}</td>
                  <td>${m.days}</td>
                  <td>${formatInr(m.total_cost)}</td>
                  <td><span class="price-badge ${m.is_estimate ? 'badge-estimated' : 'badge-verified'}">${m.is_estimate ? 'Estimated' : 'Verified'}</span></td>
                  <td><button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editMeal(${m.id})"><i class="fas fa-pencil-alt"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h6 class="mt-4 mb-3 border-bottom pb-2">Local Transport</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm">
            <thead><tr><th>Type</th><th>Vehicle</th><th>Cost/Trip</th><th>Trips/Day</th><th>Days</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${(data.local_transport || []).map(t => `
                <tr>
                  <td>${t.transport_type}</td>
                  <td>${t.vehicle_category}</td>
                  <td>${formatInr(t.cost_per_trip)}</td>
                  <td>${t.trips_per_day}</td>
                  <td>${t.days}</td>
                  <td>${formatInr(t.total_cost)}</td>
                  <td><span class="price-badge ${t.is_estimate ? 'badge-estimated' : 'badge-verified'}">${t.is_estimate ? 'Estimated' : 'Verified'}</span></td>
                  <td><button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editLocalTransport(${t.id})"><i class="fas fa-pencil-alt"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h6 class="mt-4 mb-3 border-bottom pb-2">Sightseeing &amp; Activities</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm">
            <thead><tr><th>Attraction</th><th>Entry Fee</th><th>Activity</th><th>Guide</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${(data.sightseeing || []).map(s => `
                <tr>
                  <td>${escapeHtml(s.attraction_name)}</td>
                  <td>${formatInr(s.entry_fee_per_person)}</td>
                  <td>${formatInr(s.activity_charge_per_person)}</td>
                  <td>${formatInr(s.guide_charge_per_group)}</td>
                  <td>${formatInr(s.total_cost)}</td>
                  <td><span class="price-badge ${s.is_estimate ? 'badge-estimated' : 'badge-verified'}">${s.is_estimate ? 'Estimated' : 'Verified'}</span></td>
                  <td><button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editSightseeing(${s.id})"><i class="fas fa-pencil-alt"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <h6 class="mt-4 mb-3 border-bottom pb-2">Departure Transport Estimates</h6>
        <div class="table-responsive mb-4">
          <table class="table table-sm">
            <thead><tr><th>Departure</th><th>Mode</th><th>One-Way</th><th>Return</th><th>Total</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>
              ${(data.departure_transport || []).map(t => `
                <tr>
                  <td>${escapeHtml(t.departure_city)}, ${escapeHtml(t.departure_state)}</td>
                  <td>${t.transport_mode}</td>
                  <td>${formatInr(t.one_way_fare)}</td>
                  <td>${formatInr(t.return_fare)}</td>
                  <td>${formatInr(t.total_fare)}</td>
                  <td><span class="price-badge ${t.is_estimate ? 'badge-estimated' : 'badge-verified'}">${t.is_estimate ? 'Estimated' : 'Verified'}</span></td>
                  <td><button class="btn btn-sm btn-outline-primary" onclick="adminPricing.editDepartureTransport(${t.id})"><i class="fas fa-pencil-alt"></i></button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>

        <div class="d-flex gap-2 mt-4">
          <button type="button" class="btn btn-secondary" id="btnCancelEdit">Close</button>
          <button type="button" class="btn btn-success" onclick="adminPricing.verifyPackage(${data.package_id})"><i class="fas fa-check-circle"></i> Mark All Verified</button>
        </div>
      </form>
    `;

    cardBody.innerHTML = html;
    document.getElementById('btnCancelEdit').onclick = () => {
      document.getElementById('editCard').style.display = 'none';
    };
  },

  async editAccommodation(id) {
    const amount = prompt('Enter new accommodation total amount (₹):');
    if (amount === null) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < 0) { alert('Invalid amount'); return; }
    await this.updateComponent(id, { amount: amt });
  },

  async editMeal(id) {
    const amount = prompt('Enter new meal total amount (₹):');
    if (amount === null) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < 0) { alert('Invalid amount'); return; }
    await this.updateComponent(id, { amount: amt });
  },

  async editLocalTransport(id) {
    const amount = prompt('Enter new local transport total amount (₹):');
    if (amount === null) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < 0) { alert('Invalid amount'); return; }
    await this.updateComponent(id, { amount: amt });
  },

  async editSightseeing(id) {
    const amount = prompt('Enter new sightseeing total amount (₹):');
    if (amount === null) return;
    const amt = parseFloat(amount);
    if (isNaN(amt) || amt < 0) { alert('Invalid amount'); return; }
    await this.updateComponent(id, { amount: amt });
  },

  async editDepartureTransport(id) {
    const oneWay = prompt('Enter new one-way fare (₹):');
    if (oneWay === null) return;
    const returnFare = prompt('Enter new return fare (₹):');
    if (returnFare === null) return;
    const ow = parseFloat(oneWay);
    const rt = parseFloat(returnFare);
    if (isNaN(ow) || ow < 0 || isNaN(rt) || rt < 0) { alert('Invalid amounts'); return; }
    await this.updateDepartureTransport(id, { one_way_fare: ow, return_fare: rt });
  },

  async updateComponent(componentId, updates) {
    try {
      const res = await fetch(`${API_BASE}/pricing/components/${componentId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify(updates)
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      alert('Updated successfully');
      // Reload current package
      const pkgId = document.getElementById('editPackageId').value;
      this.editPackage(parseInt(pkgId));
    } catch (e) {
      alert('Update failed: ' + e.message);
    }
  },

  async updateDepartureTransport(id, updates) {
    try {
      const res = await fetch(`${API_BASE}/pricing/components/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify(updates)
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      alert('Updated successfully');
      const pkgId = document.getElementById('editPackageId').value;
      this.editPackage(parseInt(pkgId));
    } catch (e) {
      alert('Update failed: ' + e.message);
    }
  },

  async verifyPackage(packageId) {
    if (!confirm('Mark all pricing for this package as verified? This means the prices have been confirmed by suppliers.')) return;
    try {
      const res = await fetch(`${API_BASE}/pricing/packages/${packageId}/verify`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + localStorage.getItem('token')
        },
        body: JSON.stringify({ verified: true })
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);
      alert('Package pricing marked as verified');
      this.loadPackages();
      this.editPackage(packageId);
    } catch (e) {
      alert('Verification failed: ' + e.message);
    }
  },

  setupHandlers() {
    document.getElementById('btnCloseEdit').onclick = () => {
      document.getElementById('editCard').style.display = 'none';
    };
  }
};

document.addEventListener('DOMContentLoaded', () => {
  adminPricing.init();
});
