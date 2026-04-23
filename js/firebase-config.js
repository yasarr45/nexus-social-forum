// ============================================
// NEXUS SOCIAL FORUM - FIREBASE CONFIGURATION
// ============================================

// Firebase modüllerini import et
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getAuth } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getStorage } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-storage.js';
import { getMessaging, getToken, onMessage } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging.js';

// Firebase yapılandırması
// NOT: Bu bilgileri kendi Firebase projenizden alın!
const firebaseConfig = {
  apiKey: "AIzaSyD-YOUR-API-KEY",
  authDomain: "nexus-social-forum.firebaseapp.com",
  projectId: "nexus-social-forum",
  storageBucket: "nexus-social-forum.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abc123def456ghi789",
  measurementId: "G-XXXXXXXXXX"
};

// Firebase'i başlat
const app = initializeApp(firebaseConfig);

// Servisleri dışa aktar
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
export const messaging = getMessaging(app);

// Bildirim izni iste
export async function requestNotificationPermission() {
  try {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      const token = await getToken(messaging, {
        vapidKey: 'YOUR_VAPID_KEY'
      });
      console.log('Notification token:', token);
      return token;
    }
  } catch (error) {
    console.error('Notification permission error:', error);
  }
  return null;
}

// Gelen bildirimleri dinle
onMessage(messaging, (payload) => {
  console.log('Message received:', payload);
  
  if (Notification.permission === 'granted') {
    new Notification(payload.notification.title, {
      body: payload.notification.body,
      icon: '/assets/icons/nexus-icon.png'
    });
  }
});

export default app;