/**
 * LifeFlow - Firebase Web SDK Integration Engine
 * Provides direct Firebase Storage uploads for donor avatars and medical certificates.
 */

window.LifeFlowFirebase = {
  initialized: false,
  storage: null,
  config: null,

  async init(config) {
    if (!config || !config.apiKey || config.apiKey.includes('YOUR_FIREBASE')) {
      console.warn('LifeFlow Firebase: Storage API Key not configured yet. Uploads will use local simulated storage.');
      this.initialized = false;
      return;
    }

    try {
      if (window.firebase && window.firebase.apps && !window.firebase.apps.length) {
        window.firebase.initializeApp(config);
        this.storage = window.firebase.storage();
        this.initialized = true;
        this.config = config;
        console.log('LifeFlow Firebase: Storage initialized successfully.');
      }
    } catch (err) {
      console.error('LifeFlow Firebase: Error initializing SDK', err);
      this.initialized = false;
    }
  },

  async uploadFile(file, folderPath = 'donors/avatars') {
    if (!file) return null;

    if (this.initialized && this.storage) {
      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${folderPath}/${Date.now()}_${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
        const storageRef = this.storage.ref().child(fileName);
        const snapshot = await storageRef.put(file);
        const downloadUrl = await snapshot.ref.getDownloadURL();
        console.log('Firebase Storage Upload Success:', downloadUrl);
        return downloadUrl;
      } catch (err) {
        console.error('Firebase Storage upload failed, using fallback reader:', err);
      }
    }

    // Fallback client-side Data URL converter for local image preview storage
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        resolve(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }
};
