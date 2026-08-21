/**
 * LifeFlow - Core Front-End Controller & State Handler
 */

document.addEventListener('DOMContentLoaded', async () => {
  window.LifeFlowApp = {
    selectedBloodGroup: 'ALL',
    searchRadiusKm: 2500,
    userLocation: { lat: 20.5937, lng: 78.9629 }, // Default India Center
    config: {},

    async init() {
      // 1. Fetch System Config (Google Maps & Firebase Keys)
      await this.loadConfig();

      // 2. Initialize Geolocation if permitted
      this.detectUserLocation();

      // 3. Initialize Notification System
      LifeFlowNotifications.init();

      // 4. Load & Render Initial Data
      await this.refreshAllData();

      // 5. Setup UI Event Listeners
      this.setupEventListeners();
    },

    async loadConfig() {
      try {
        const res = await fetch('/api/config');
        const data = await res.json();
        this.config = data;

        // Init Firebase
        if (window.LifeFlowFirebase && data.firebase_config) {
          window.LifeFlowFirebase.init(data.firebase_config);
        }

        // Init Map
        if (window.LifeFlowMap) {
          await window.LifeFlowMap.init(
            data.google_maps_api_key,
            this.userLocation.lat,
            this.userLocation.lng
          );
        }
      } catch (err) {
        console.error('Error loading config:', err);
      }
    },

    detectUserLocation() {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            this.userLocation = {
              lat: pos.coords.latitude,
              lng: pos.coords.longitude
            };
            if (window.LifeFlowMap && window.LifeFlowMap.mapInstance) {
              window.LifeFlowMap.init(
                this.config.google_maps_api_key,
                this.userLocation.lat,
                this.userLocation.lng
              );
            }
          },
          (err) => console.log('Location access denied or unavailable:', err.message),
          { timeout: 8000 }
        );
      }
    },

    async refreshAllData() {
      await Promise.all([
        this.fetchStats(),
        this.fetchDonors(),
        this.fetchRequests()
      ]);
    },

    async fetchStats() {
      try {
        const res = await fetch('/api/stats');
        const data = await res.json();
        document.getElementById('stat-total-donors').textContent = data.total_donors || 0;
        document.getElementById('stat-available-donors').textContent = data.available_donors || 0;
        document.getElementById('stat-open-requests').textContent = data.open_requests || 0;
        document.getElementById('stat-lives-saved').textContent = data.lives_saved || 0;
      } catch (err) {
        console.error('Error fetching stats:', err);
      }
    },

    async fetchDonors() {
      try {
        const params = new URLSearchParams({
          blood_group: this.selectedBloodGroup,
          radius: this.searchRadiusKm,
          lat: this.userLocation.lat,
          lng: this.userLocation.lng,
          available_only: 'true'
        });

        const res = await fetch(`/api/donors?${params.toString()}`);
        const data = await res.json();
        const donors = data.donors || [];

        this.renderDonorsList(donors);
        if (window.LifeFlowMap) {
          window.LifeFlowMap.renderDonorsOnMap(
            donors,
            this.userLocation.lat,
            this.userLocation.lng,
            this.searchRadiusKm
          );
        }
      } catch (err) {
        console.error('Error fetching donors:', err);
      }
    },

    renderDonorsList(donors) {
      const container = document.getElementById('donors-list-container');
      if (!container) return;

      if (donors.length === 0) {
        container.innerHTML = `
          <div style="text-align:center; color:#94a3b8; padding:3rem; background:var(--bg-card); border-radius:var(--radius-lg);">
            <div style="font-size:2rem; margin-bottom:0.5rem;">🩸</div>
            <strong>No active donors found in this radius.</strong>
            <p style="font-size:0.85rem; margin-top:0.3rem;">Try increasing the search radius or selecting 'ALL' blood groups.</p>
          </div>
        `;
        return;
      }

      container.innerHTML = donors.map(d => `
        <div class="donor-item-card">
          <div class="donor-avatar-wrap">
            <img src="${d.photo_url}" class="donor-avatar" alt="${d.name}" onerror="this.onerror=null; this.src='https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&q=80';" />
            <span class="donor-blood-badge">${d.blood_group}</span>
          </div>
          <div class="donor-details">
            <div class="donor-name">${d.name}</div>
            <div class="donor-meta">
              <span class="donor-meta-item">
                <span class="status-indicator ${d.is_available ? 'available' : 'unavailable'}"></span>
                ${d.is_available ? 'Available' : 'Unavailable'}
              </span>
              ${d.distance_km !== null ? `<span class="donor-meta-item">📍 ${d.distance_km} km away</span>` : ''}
              <span class="donor-meta-item">❤️ ${d.total_donations} Donations</span>
            </div>
            <div style="font-size:0.85rem; color:#cbd5e1; margin-top:0.3rem;">
              📞 <a href="tel:${d.phone}" style="color:var(--primary-hover); text-decoration:none; font-weight:bold;">${d.phone}</a>
              <span style="margin: 0 0.4rem; opacity:0.4;">|</span> ${d.address}
            </div>
          </div>
          <button class="btn btn-secondary" onclick="window.location.href='tel:${d.phone}'" title="Contact Donor">
            Call
          </button>
        </div>
      `).join('');
    },

    async fetchRequests() {
      try {
        const res = await fetch('/api/requests?status=Open');
        const data = await res.json();
        const requests = data.requests || [];
        this.renderRequestsGrid(requests);
      } catch (err) {
        console.error('Error fetching requests:', err);
      }
    },

    renderRequestsGrid(requests) {
      const container = document.getElementById('requests-grid-container');
      if (!container) return;

      if (requests.length === 0) {
        container.innerHTML = `
          <div style="grid-column:1/-1; text-align:center; color:#94a3b8; padding:3rem; background:var(--bg-card); border-radius:var(--radius-lg);">
            <div style="font-size:2rem; margin-bottom:0.5rem;">💚</div>
            <strong>No active emergency requests right now.</strong>
          </div>
        `;
        return;
      }

      container.innerHTML = requests.map(r => `
        <div class="request-card urgency-${r.urgency}">
          <div class="request-card-header">
            <div>
              <span class="urgency-tag ${r.urgency}">${r.urgency}</span>
              <h3 class="request-patient-name" style="margin-top:0.5rem;">${r.patient_name}</h3>
            </div>
            <div style="background:var(--primary); color:#fff; font-family:'Outfit'; font-weight:800; font-size:1.2rem; padding:0.4rem 0.8rem; border-radius:10px; box-shadow:0 0 10px var(--primary-glow);">
              ${r.blood_group}
            </div>
          </div>
          <div class="request-hospital">🏥 ${r.hospital_name}</div>
          
          <div class="request-details-list">
            <div>📍 <strong>Address:</strong> ${r.address}</div>
            <div>💉 <strong>Units Needed:</strong> ${r.units_needed} Unit(s)</div>
            <div>📞 <strong>Emergency Contact:</strong> <a href="tel:${r.contact_phone}" style="color:var(--primary-hover); font-weight:bold;">${r.contact_phone}</a></div>
            ${r.additional_notes ? `<div style="font-style:italic; color:#94a3b8; margin-top:0.2rem;">"${r.additional_notes}"</div>` : ''}
          </div>

          <div style="display:flex; gap:0.75rem; justify-content:space-between; align-items:center;">
            <button class="btn btn-primary" style="flex-grow:1;" onclick="window.location.href='tel:${r.contact_phone}'">
              🩸 I Can Donate
            </button>
            <button class="btn btn-secondary" onclick="LifeFlowApp.fulfillRequest(${r.id})" title="Mark as Fulfilled">
              ✓
            </button>
          </div>
        </div>
      `).join('');
    },

    async fulfillRequest(id) {
      if (!confirm('Mark this blood request as fulfilled?')) return;
      try {
        await fetch(`/api/requests/${id}/fulfill`, { method: 'PUT' });
        LifeFlowNotifications.showToast('Request Updated', 'Blood request marked as fulfilled.');
        this.refreshAllData();
      } catch (e) {
        console.error(e);
      }
    },

    setupEventListeners() {
      // Blood Group Pills Filter
      document.querySelectorAll('.blood-pill').forEach(btn => {
        btn.addEventListener('click', (e) => {
          document.querySelectorAll('.blood-pill').forEach(p => p.classList.remove('active'));
          const pill = e.target.closest('.blood-pill');
          if (pill) {
            pill.classList.add('active');
            this.selectedBloodGroup = pill.dataset.group;
            this.fetchDonors();
          }
        });
      });

      // Search Radius Slider
      const radiusSlider = document.getElementById('radius-slider');
      const radiusValLabel = document.getElementById('radius-val');
      if (radiusSlider && radiusValLabel) {
        radiusSlider.addEventListener('input', (e) => {
          this.searchRadiusKm = parseInt(e.target.value);
          radiusValLabel.textContent = `${this.searchRadiusKm} km`;
          this.fetchDonors();
        });
      }

      // Modals Open & Close Handlers
      this.bindModal('btn-open-register', 'modal-register-donor');
      this.bindModal('btn-open-request', 'modal-request-blood');
      this.bindModal('btn-open-qr', 'modal-qr-code');
      this.bindModal('btn-open-qr-hero', 'modal-qr-code');

      // Notification Drawer Toggle
      const notifBtn = document.getElementById('btn-toggle-notifications');
      const drawer = document.getElementById('notification-drawer');
      const closeDrawerBtn = document.getElementById('btn-close-drawer');
      
      if (notifBtn && drawer) {
        notifBtn.addEventListener('click', () => drawer.classList.toggle('open'));
      }
      if (closeDrawerBtn && drawer) {
        closeDrawerBtn.addEventListener('click', () => drawer.classList.remove('open'));
      }

      // Donor Registration Form Submit
      const regForm = document.getElementById('form-register-donor');
      if (regForm) {
        regForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          await this.handleDonorRegistration(e.target);
        });
      }

      // Emergency Blood Request Form Submit
      const reqForm = document.getElementById('form-request-blood');
      if (reqForm) {
        reqForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          await this.handleCreateRequest(e.target);
        });
      }

      // Settings Form Submit
      const settingsForm = document.getElementById('form-settings');
      if (settingsForm) {
        settingsForm.addEventListener('submit', async (e) => {
          e.preventDefault();
          await this.handleSaveSettings(e.target);
        });
      }
    },

    bindModal(btnId, modalId) {
      const btn = document.getElementById(btnId);
      const modal = document.getElementById(modalId);
      if (!btn || !modal) return;

      btn.addEventListener('click', () => modal.classList.add('active'));
      modal.querySelectorAll('.modal-close-trigger').forEach(el => {
        el.addEventListener('click', () => modal.classList.remove('active'));
      });
    },

    async handleDonorRegistration(form) {
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Uploading & Saving...';

      try {
        let photoUrl = null;
        const photoFile = document.getElementById('register-photo').files[0];
        if (photoFile && window.LifeFlowFirebase) {
          photoUrl = await window.LifeFlowFirebase.uploadFile(photoFile, 'donors/avatars');
        }

        const payload = {
          name: form.name.value,
          blood_group: form.blood_group.value,
          phone: form.phone.value,
          email: form.email.value,
          address: form.address.value,
          latitude: parseFloat(form.latitude.value) || this.userLocation.lat,
          longitude: parseFloat(form.longitude.value) || this.userLocation.lng,
          is_available: true,
          photo_url: photoUrl
        };

        const res = await fetch('/api/donors', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        if (!res.ok) throw new Error('Registration failed');

        LifeFlowNotifications.showToast('Registration Success!', 'Welcome to the LifeFlow Donor Network!');
        document.getElementById('modal-register-donor').classList.remove('active');
        form.reset();
        this.refreshAllData();
      } catch (err) {
        alert('Error registering donor: ' + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Complete Registration';
      }
    },

    async handleCreateRequest(form) {
      const submitBtn = form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Broadcasting Request...';

      try {
        const payload = {
          patient_name: form.patient_name.value,
          blood_group: form.blood_group.value,
          units_needed: parseInt(form.units_needed.value),
          hospital_name: form.hospital_name.value,
          address: form.address.value,
          latitude: parseFloat(form.latitude.value) || this.userLocation.lat,
          longitude: parseFloat(form.longitude.value) || this.userLocation.lng,
          urgency: form.urgency.value,
          contact_phone: form.contact_phone.value,
          additional_notes: form.additional_notes.value
        };

        const res = await fetch('/api/requests', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to submit request');

        LifeFlowNotifications.showToast('Request Broadcasted!', `Notifications sent to ${data.notifications_sent} matching donors nearby!`);
        document.getElementById('modal-request-blood').classList.remove('active');
        form.reset();
        this.refreshAllData();
      } catch (err) {
        alert('Error posting request: ' + err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Broadcast Request';
      }
    },

    async handleSaveSettings(form) {
      const gKey = form.google_maps_api_key.value;
      const fbKey = form.firebase_api_key.value;
      const fbBucket = form.firebase_storage_bucket.value;

      try {
        const res = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            google_maps_api_key: gKey,
            firebase_config: {
              apiKey: fbKey,
              storageBucket: fbBucket
            }
          })
        });

        if (res.ok) {
          LifeFlowNotifications.showToast('Settings Saved', 'Google Maps & Firebase credentials updated.');
          document.getElementById('modal-settings').classList.remove('active');
          location.reload();
        }
      } catch (err) {
        alert('Error saving settings: ' + err.message);
      }
    }
  };

  window.LifeFlowApp.init();
});
