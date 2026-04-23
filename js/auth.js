// ============================================
// NEXUS SOCIAL FORUM - AUTHENTICATION SERVICE
// ============================================

import { auth, db } from './firebase-config.js';
import { 
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
  onAuthStateChanged,
  sendPasswordResetEmail,
  GoogleAuthProvider,
  GithubAuthProvider,
  signInWithPopup
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js';
import { 
  doc, setDoc, getDoc, updateDoc, serverTimestamp 
} from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';

class AuthService {
  constructor() {
    this.currentUser = null;
    this.authStateListeners = [];
    this.init();
  }

  init() {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          const userDoc = await getDoc(doc(db, 'users', user.uid));
          if (userDoc.exists()) {
            this.currentUser = { 
              id: user.uid, 
              ...userDoc.data() 
            };
            
            // Online durumunu güncelle
            await updateDoc(doc(db, 'users', user.uid), {
              isOnline: true,
              lastSeen: serverTimestamp()
            });
          }
        } catch (error) {
          console.error('Kullanıcı bilgisi alınamadı:', error);
        }
        
        this.notifyListeners(true);
      } else {
        this.currentUser = null;
        this.notifyListeners(false);
      }
    });
  }

  onAuthChange(callback) {
    this.authStateListeners.push(callback);
    // Mevcut durumu hemen bildir
    callback(!!this.currentUser);
  }

  notifyListeners(isLoggedIn) {
    this.authStateListeners.forEach(cb => cb(isLoggedIn));
  }

  async register(email, password, username, fullName = '') {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await updateProfile(user, { displayName: username });

      await setDoc(doc(db, 'users', user.uid), {
        email: email,
        username: username,
        fullName: fullName,
        bio: '',
        avatar: '',
        coverImage: '',
        role: 'user',
        isVerified: false,
        isOnline: true,
        lastSeen: serverTimestamp(),
        followersCount: 0,
        followingCount: 0,
        postsCount: 0,
        createdAt: serverTimestamp()
      });

      return { success: true, user };
    } catch (error) {
      let message = 'Kayıt başarısız.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          message = 'Bu e-posta adresi zaten kullanılıyor.';
          break;
        case 'auth/invalid-email':
          message = 'Geçersiz e-posta adresi.';
          break;
        case 'auth/weak-password':
          message = 'Şifre çok zayıf. En az 6 karakter olmalı.';
          break;
        default:
          message = error.message;
      }
      
      return { success: false, error: message };
    }
  }

  async login(email, password) {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      await updateDoc(doc(db, 'users', userCredential.user.uid), {
        isOnline: true,
        lastSeen: serverTimestamp()
      });

      return { success: true, user: userCredential.user };
    } catch (error) {
      let message = 'Giriş başarısız.';
      
      switch (error.code) {
        case 'auth/user-not-found':
          message = 'Bu e-posta ile kayıtlı hesap bulunamadı.';
          break;
        case 'auth/wrong-password':
          message = 'Hatalı şifre.';
          break;
        case 'auth/invalid-email':
          message = 'Geçersiz e-posta adresi.';
          break;
        case 'auth/invalid-credential':
          message = 'E-posta veya şifre hatalı.';
          break;
        default:
          message = error.message;
      }
      
      return { success: false, error: message };
    }
  }

  async logout() {
    try {
      const user = auth.currentUser;
      if (user) {
        await updateDoc(doc(db, 'users', user.uid), {
          isOnline: false,
          lastSeen: serverTimestamp()
        });
      }
      
      await signOut(auth);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async resetPassword(email) {
    try {
      await sendPasswordResetEmail(auth, email);
      return { success: true, message: 'Şifre sıfırlama bağlantısı e-posta adresinize gönderildi.' };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async loginWithGoogle() {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      
      // İlk giriş ise kullanıcı dökümanı oluştur
      const userDoc = await getDoc(doc(db, 'users', result.user.uid));
      if (!userDoc.exists()) {
        await setDoc(doc(db, 'users', result.user.uid), {
          email: result.user.email,
          username: result.user.displayName || result.user.email.split('@')[0],
          fullName: result.user.displayName || '',
          bio: '',
          avatar: result.user.photoURL || '',
          role: 'user',
          isVerified: false,
          isOnline: true,
          followersCount: 0,
          followingCount: 0,
          postsCount: 0,
          createdAt: serverTimestamp()
        });
      }
      
      return { success: true, user: result.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async loginWithGithub() {
    try {
      const provider = new GithubAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return { success: true, user: result.user };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  isAuthenticated() {
    return !!auth.currentUser;
  }

  getCurrentUser() {
    return this.currentUser;
  }

  isAdmin() {
    return this.currentUser?.role === 'admin';
  }
}

export const authService = new AuthService();