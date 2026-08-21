/**
 * LifeFlow - Interactive Location & Maps Engine
 * Supports Google Maps API with seamless Leaflet/OpenStreetMap fallback.
 */

window.LifeFlowMap = {
  mapInstance: null,
  markers: [],
  radiusCircle: null,
  isGoogleMaps: false,
  selectedLocation: { lat: 20.5937, lng: 78.9629 }, // Default India Center

  async init(apiKey, defaultLat = 20.5937, defaultLng = 78.9629) {
    this.selectedLocation = { lat: defaultLat, lng: defaultLng };

    if (apiKey && apiKey.trim().length > 10 && !apiKey.includes('YOUR_GOOGLE')) {
      try {
        await this.loadGoogleMapsScript(apiKey);
        this.initGoogleMap(defaultLat, defaultLng);
        this.isGoogleMaps = true;
        const label = document.getElementById('map-type-label');
        if (label) label.textContent = 'Google Maps API (Active - India)';
        return;
      } catch (err) {
        console.warn('Google Maps API load failed, switching to Leaflet fallback.', err);
      }
    }

    // Leaflet / OpenStreetMap Fallback
    this.initLeafletMap(defaultLat, defaultLng);
    this.isGoogleMaps = false;
    const label = document.getElementById('map-type-label');
    if (label) label.textContent = 'OpenStreetMap Engine (Active - India)';
  },

  loadGoogleMapsScript(apiKey) {
    return new Promise((resolve, reject) => {
      if (window.google && window.google.maps) {
        resolve();
        return;
      }
      const script = document.createElement('script');
      script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=places,geometry`;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = (e) => reject(e);
      document.head.appendChild(script);
    });
  },

  initGoogleMap(lat, lng) {
    const mapElement = document.getElementById('map-container');
    if (!mapElement) return;

    if (this.mapInstance) {
      if (typeof this.mapInstance.remove === 'function') {
        this.mapInstance.remove();
      }
      this.mapInstance = null;
    }
    delete mapElement._leaflet_id;
    mapElement.innerHTML = ''; // Clear container

    const mapOptions = {
      center: { lat, lng },
      zoom: 5,
      styles: [
        { elementType: 'geometry', stylers: [{ color: '#1d2c4d' }] },
        { elementType: 'labels.text.fill', stylers: [{ color: '#8ec3b9' }] },
        { elementType: 'labels.text.stroke', stylers: [{ color: '#1a3646' }] },
        { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1626' }] },
        { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#304a7d' }] }
      ]
    };

    this.mapInstance = new google.maps.Map(mapElement, mapOptions);

    this.mapInstance.addListener('click', (e) => {
      this.selectedLocation = { lat: e.latLng.lat(), lng: e.latLng.lng() };
      this.triggerLocationChange(this.selectedLocation);
    });
  },

  initLeafletMap(lat, lng) {
    const mapElement = document.getElementById('map-container');
    if (!mapElement) return;
    
    if (this.mapInstance) {
      if (typeof this.mapInstance.remove === 'function') {
        this.mapInstance.remove();
      }
      this.mapInstance = null;
    }
    delete mapElement._leaflet_id;
    mapElement.innerHTML = ''; // Clear

    if (window.L) {
      this.mapInstance = L.map(mapElement).setView([lat, lng], 5);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }).addTo(this.mapInstance);

      this.mapInstance.on('click', (e) => {
        this.selectedLocation = { lat: e.latlng.lat, lng: e.latlng.lng };
        this.triggerLocationChange(this.selectedLocation);
      });

      setTimeout(() => {
        if (this.mapInstance && typeof this.mapInstance.invalidateSize === 'function') {
          this.mapInstance.invalidateSize();
        }
      }, 200);
    } else {
      mapElement.innerHTML = '<div style="color:white; padding:2rem; text-align:center;">Loading interactive map engine...</div>';
    }
  },

  renderDonorsOnMap(donors, centerLat, centerLng, radiusKm = 50) {
    this.clearMarkers();
    if (!this.mapInstance) return;

    if (this.isGoogleMaps) {
      const bounds = new google.maps.LatLngBounds();
      
      // Radius Circle
      if (this.radiusCircle) this.radiusCircle.setMap(null);
      this.radiusCircle = new google.maps.Circle({
        strokeColor: '#D90429',
        strokeOpacity: 0.6,
        strokeWeight: 2,
        fillColor: '#D90429',
        fillOpacity: 0.08,
        map: this.mapInstance,
        center: { lat: centerLat, lng: centerLng },
        radius: radiusKm * 1000
      });

      donors.forEach(donor => {
        const dLat = parseFloat(donor.latitude);
        const dLng = parseFloat(donor.longitude);
        if (isNaN(dLat) || isNaN(dLng)) return;

        const pos = { lat: dLat, lng: dLng };
        const marker = new google.maps.Marker({
          position: pos,
          map: this.mapInstance,
          title: `${donor.name} (${donor.blood_group})`,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 9,
            fillColor: donor.is_available ? '#D90429' : '#64748B',
            fillOpacity: 1,
            strokeWeight: 2,
            strokeColor: '#FFFFFF'
          }
        });

        const infoWindow = new google.maps.InfoWindow({
          content: `
            <div style="color:#111; padding:6px; font-family:sans-serif;">
              <strong style="font-size:14px; color:#d90429;">${donor.name}</strong>
              <div style="margin-top:4px; font-weight:bold;">Group: ${donor.blood_group}</div>
              <div style="font-size:12px; color:#555;">Phone: ${donor.phone}</div>
              <div style="font-size:11px; color:#777;">${donor.address}</div>
            </div>
          `
        });

        marker.addListener('click', () => infoWindow.open(this.mapInstance, marker));
        this.markers.push(marker);
        bounds.extend(pos);
      });

    } else if (window.L) {
      // Leaflet rendering
      if (this.radiusCircle) this.mapInstance.removeLayer(this.radiusCircle);

      this.radiusCircle = L.circle([centerLat, centerLng], {
        color: '#D90429',
        fillColor: '#D90429',
        fillOpacity: 0.1,
        radius: radiusKm * 1000
      }).addTo(this.mapInstance);

      donors.forEach(donor => {
        const dLat = parseFloat(donor.latitude);
        const dLng = parseFloat(donor.longitude);
        if (isNaN(dLat) || isNaN(dLng)) return;

        const marker = L.circleMarker([dLat, dLng], {
          radius: 8,
          fillColor: donor.is_available ? '#D90429' : '#64748B',
          color: '#FFFFFF',
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9
        }).addTo(this.mapInstance);

        marker.bindPopup(`
          <div style="font-family:sans-serif;">
            <b style="color:#d90429;">${donor.name} (${donor.blood_group})</b><br/>
            <span>📞 ${donor.phone}</span><br/>
            <small style="color:#666;">${donor.address}</small>
          </div>
        `);
        this.markers.push(marker);
      });
    }
  },

  clearMarkers() {
    if (this.isGoogleMaps) {
      this.markers.forEach(m => m.setMap(null));
    } else if (this.mapInstance && window.L) {
      this.markers.forEach(m => this.mapInstance.removeLayer(m));
    }
    this.markers = [];
  },

  triggerLocationChange(coords) {
    const latInput = document.getElementById('register-lat');
    const lngInput = document.getElementById('register-lng');
    const reqLatInput = document.getElementById('request-lat');
    const reqLngInput = document.getElementById('request-lng');

    if (latInput) latInput.value = coords.lat.toFixed(6);
    if (lngInput) lngInput.value = coords.lng.toFixed(6);
    if (reqLatInput) reqLatInput.value = coords.lat.toFixed(6);
    if (reqLngInput) reqLngInput.value = coords.lng.toFixed(6);
  }
};

