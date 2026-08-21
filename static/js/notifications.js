/**
 * LifeFlow - Real-time Notification System
 * Handles web notifications, audio alerts, and in-app drawer management.
 */

window.LifeFlowNotifications = {
  unreadCount: 0,
  notifications: [],
  soundEnabled: true,
  audioContext: null,

  init() {
    this.requestPermission();
    this.fetchNotifications();
    
    // Poll for emergency blood request notifications every 10 seconds
    setInterval(() => {
      this.fetchNotifications(true);
    }, 10000);
  },

  async requestPermission() {
    if ('Notification' in window && Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      try {
        await Notification.requestPermission();
      } catch (e) {
        console.log('Notification permission request error', e);
      }
    }
  },

  async fetchNotifications(isPoll = false) {
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      
      const newUnread = data.unread_count || 0;
      if (isPoll && newUnread > this.unreadCount) {
        // Trigger sound & desktop notification for new emergency
        const latestNotif = data.notifications && data.notifications.length > 0 ? data.notifications[0] : null;
        if (latestNotif && !latestNotif.is_read) {
          this.playAlertSound();
          this.showDesktopNotification(latestNotif.title, latestNotif.message);
          this.showToast(latestNotif.title, latestNotif.message);
        }
      }

      this.unreadCount = newUnread;
      this.notifications = data.notifications || [];
      this.updateBadge();
      this.renderDrawer();
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    }
  },

  updateBadge() {
    const badge = document.getElementById('notif-badge');
    if (!badge) return;
    if (this.unreadCount > 0) {
      badge.textContent = this.unreadCount > 99 ? '99+' : this.unreadCount;
      badge.style.display = 'flex';
    } else {
      badge.style.display = 'none';
    }
  },

  renderDrawer() {
    const container = document.getElementById('drawer-notifications-list');
    if (!container) return;

    if (this.notifications.length === 0) {
      container.innerHTML = '<div style="text-align:center; color:#94a3b8; padding:2rem;">No notifications right now.</div>';
      return;
    }

    container.innerHTML = this.notifications.map(n => `
      <div class="notif-item ${n.is_read ? '' : 'unread'}" onclick="LifeFlowNotifications.markAsRead(${n.id})">
        <div class="notif-title">${n.title}</div>
        <div class="notif-msg">${n.message}</div>
        <div class="notif-time">${n.created_at}</div>
      </div>
    `).join('');
  },

  async markAsRead(id) {
    try {
      await fetch(`/api/notifications/${id}/read`, { method: 'PUT' });
      this.fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  },

  async clearAll() {
    try {
      await fetch('/api/notifications/clear-all', { method: 'POST' });
      this.fetchNotifications();
    } catch (e) {
      console.error(e);
    }
  },

  showDesktopNotification(title, body) {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, {
        body: body,
        icon: 'https://cdn-icons-png.flaticon.com/512/1297/1297136.png'
      });
    }
  },

  showToast(title, msg) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `
      <div style="font-size:1.4rem;">🩸</div>
      <div>
        <div style="font-weight:bold; font-size:0.9rem;">${title}</div>
        <div style="font-size:0.8rem; color:#cbd5e1;">${msg}</div>
      </div>
    `;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 5000);
  },

  playAlertSound() {
    if (!this.soundEnabled) return;
    try {
      if (!this.audioContext) {
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
      }
      if (this.audioContext.state === 'suspended') {
        this.audioContext.resume();
      }
      const ctx = this.audioContext;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(440, ctx.currentTime + 0.3);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {
      console.log('Audio chime error:', e);
    }
  }
};

