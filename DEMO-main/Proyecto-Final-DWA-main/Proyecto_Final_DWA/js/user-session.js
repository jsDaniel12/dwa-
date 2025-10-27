// ====================================
// USER SESSION MANAGER
// Archivo: js/user-session.js
// USO: Importar en cualquier vista para obtener datos del usuario
// ====================================

import { auth, db } from './firebase-config.js';
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";
import { doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js";

// ====================================
// CLASE: UserSession
// ====================================
class UserSession {
  constructor() {
    this.currentUser = null;
    this.userData = null;
    this.isInitialized = false;
  }

  // ====================================
  // INICIALIZAR SESIÓN
  // ====================================
  async init() {
    return new Promise((resolve, reject) => {
      onAuthStateChanged(auth, async (user) => {
        if (user) {
          this.currentUser = user;
          await this.loadUserData(user.uid);
          this.isInitialized = true;
          resolve(this.userData);
        } else {
          this.currentUser = null;
          this.userData = null;
          this.isInitialized = true;
          resolve(null);
        }
      });
    });
  }

  // ====================================
  // CARGAR DATOS DEL USUARIO DESDE FIRESTORE
  // ====================================
  async loadUserData(uid) {
    try {
      const userRef = doc(db, "usuarios", uid);
      const userSnap = await getDoc(userRef);
      
      if (userSnap.exists()) {
        this.userData = userSnap.data();
        
        // Actualizar sessionStorage
        sessionStorage.setItem('isLoggedIn', 'true');
        sessionStorage.setItem('userId', uid);
        sessionStorage.setItem('userEmail', this.userData.email);
        sessionStorage.setItem('userName', this.userData.nombre);
        sessionStorage.setItem('userRole', this.userData.rol);
        
        console.log('✅ Usuario cargado:', this.userData.nombre);
        return this.userData;
      } else {
        console.error('❌ No se encontró el documento del usuario');
        return null;
      }
    } catch (error) {
      console.error('❌ Error al cargar datos del usuario:', error);
      return null;
    }
  }

  // ====================================
  // OBTENER UUID DEL USUARIO
  // ====================================
  getUID() {
    return this.currentUser?.uid || sessionStorage.getItem('userId') || null;
  }

  // ====================================
  // OBTENER ROL DEL USUARIO
  // ====================================
  getRole() {
    return this.userData?.rol || sessionStorage.getItem('userRole') || null;
  }

  // ====================================
  // OBTENER NOMBRE DEL USUARIO
  // ====================================
  getName() {
    return this.userData?.nombre || sessionStorage.getItem('userName') || null;
  }

  // ====================================
  // OBTENER EMAIL DEL USUARIO
  // ====================================
  getEmail() {
    return this.userData?.email || sessionStorage.getItem('userEmail') || null;
  }

  // ====================================
  // OBTENER FOTO DE PERFIL
  // ====================================
  getPhoto() {
    return this.userData?.fotoPerfil || null;
  }

  // ====================================
  // OBTENER PUNTOS
  // ====================================
  getPoints() {
    return this.userData?.puntos || 0;
  }

  // ====================================
  // OBTENER MEDALLAS
  // ====================================
  getMedals() {
    return this.userData?.medallas || [];
  }

  // ====================================
  // OBTENER PROGRESO
  // ====================================
  getProgress() {
    return this.userData?.progreso || {};
  }

  // ====================================
  // OBTENER TODOS LOS DATOS
  // ====================================
  getAllData() {
    return {
      uid: this.getUID(),
      email: this.getEmail(),
      nombre: this.getName(),
      rol: this.getRole(),
      fotoPerfil: this.getPhoto(),
      puntos: this.getPoints(),
      medallas: this.getMedals(),
      progreso: this.getProgress(),
      raw: this.userData
    };
  }

  // ====================================
  // VERIFICAR SI ESTÁ AUTENTICADO
  // ====================================
  isAuthenticated() {
    return this.currentUser !== null || sessionStorage.getItem('isLoggedIn') === 'true';
  }

  // ====================================
  // VERIFICAR SI ES ADMIN
  // ====================================
  isAdmin() {
    return this.getRole() === 'admin';
  }

  // ====================================
  // VERIFICAR SI ES ESTUDIANTE
  // ====================================
  isStudent() {
    return this.getRole() === 'estudiante';
  }

  // ====================================
  // ACTUALIZAR ÚLTIMA CONEXIÓN
  // ====================================
  async updateLastConnection() {
    if (!this.currentUser) return;
    
    try {
      const userRef = doc(db, "usuarios", this.currentUser.uid);
      await setDoc(userRef, {
        ultimaConexion: serverTimestamp()
      }, { merge: true });
    } catch (error) {
      console.error('Error al actualizar última conexión:', error);
    }
  }

  // ====================================
  // CERRAR SESIÓN
  // ====================================
  async logout() {
    try {
      await signOut(auth);
      sessionStorage.clear();
      this.currentUser = null;
      this.userData = null;
      console.log('✅ Sesión cerrada correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error al cerrar sesión:', error);
      return false;
    }
  }

  // ====================================
  // RECARGAR DATOS DEL USUARIO
  // ====================================
  async reload() {
    if (this.currentUser) {
      await this.loadUserData(this.currentUser.uid);
    }
  }
}

// ====================================
// CREAR INSTANCIA ÚNICA (SINGLETON)
// ====================================
const userSession = new UserSession();

// ====================================
// EXPORTAR INSTANCIA Y CLASE
// ====================================
export default userSession;
export { UserSession };