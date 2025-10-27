// ====================================
// LOGIN.JS - Sistema de Login/Registro
// Archivo: js/login.js
// ====================================

import { auth, db } from './firebase-config.js';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  updateProfile,
  signOut  // ✅ AGREGADO PARA CERRAR SESIÓN DESPUÉS DEL REGISTRO
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";
import {
  doc,
  setDoc,
  serverTimestamp,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js";

const provider = new GoogleAuthProvider();

// ====================================
// FUNCIÓN TOGGLE FORM
// ====================================
function toggleForm() {
  const container = document.getElementById('loginContainer');
  const welcomeContent = document.getElementById('welcomeContent');

  if (container.classList.contains('toggle')) {
    container.classList.remove('toggle');
    welcomeContent.innerHTML = `
      <i class="bi bi-book" style="font-size: 4rem; margin-bottom: 20px;"></i>
      <h3>¡Bienvenido a Aula360!</h3>
      <p>Ingrese sus datos para disfrutar de la mejor experiencia de aprendizaje</p>
      <button class="btn-custom" onclick="toggleForm()">Registrarse</button>
    `;
  } else {
    container.classList.add('toggle');
    welcomeContent.innerHTML = `
      <i class="bi bi-book" style="font-size: 4rem; margin-bottom: 20px;"></i>
      <h3>¿Ya tienes cuenta?</h3>
      <p>Inicia sesión para acceder a todos tus cursos</p>
      <button class="btn-custom" onclick="toggleForm()">Iniciar Sesión</button>
    `;
  }
}

window.toggleForm = toggleForm;

// ====================================
// FUNCIÓN DE NOTIFICACIONES (TOAST)
// ====================================
function showToast(message, type = 'info', title = '') {
  const toastContainer = document.getElementById('toastContainer');
  const config = {
    success: { 
      bgColor: 'bg-success', 
      textColor: 'text-white', 
      icon: 'bi-check-circle', 
      title: title || 'Éxito' 
    },
    error: { 
      bgColor: 'bg-danger', 
      textColor: 'text-white', 
      icon: 'bi-x-circle', 
      title: title || 'Error' 
    },
    info: { 
      bgColor: 'bg-info', 
      textColor: 'text-white', 
      icon: 'bi-info-circle', 
      title: title || 'Información' 
    }
  };
  
  const currentConfig = config[type] || config.info;
  const toastId = 'toast-' + Date.now();

  const toastHTML = `
    <div class="toast ${currentConfig.bgColor} ${currentConfig.textColor}" role="alert" id="${toastId}" data-bs-delay="4000">
      <div class="toast-header ${currentConfig.bgColor} ${currentConfig.textColor} border-0">
        <i class="bi ${currentConfig.icon} me-2"></i>
        <strong class="me-auto">${currentConfig.title}</strong>
        <button type="button" class="btn-close btn-close-white" data-bs-dismiss="toast"></button>
      </div>
      <div class="toast-body">${message}</div>
    </div>
  `;
  
  toastContainer.insertAdjacentHTML('beforeend', toastHTML);
  const toastElement = document.getElementById(toastId);
  const bsToast = new bootstrap.Toast(toastElement);
  bsToast.show();
  toastElement.addEventListener('hidden.bs.toast', () => toastElement.remove());
}

// ====================================
// CREAR DOCUMENTO DE USUARIO EN FIRESTORE
// ====================================
async function crearDocumentoUsuario(uid, datosUsuario) {
  try {
    const userRef = doc(db, "usuarios", uid);
    
    const documentoUsuario = {
      uid: uid,
      email: datosUsuario.email,
      nombre: datosUsuario.nombre || datosUsuario.email.split('@')[0],
      rol: "estudiante",
      puntos: 0,
      medallas: [],
      progreso: {},
      fotoPerfil: datosUsuario.fotoPerfil || `https://ui-avatars.com/api/?name=${encodeURIComponent(datosUsuario.nombre || datosUsuario.email)}&background=6B0F1A&color=fff&size=200`,
      fechaRegistro: serverTimestamp(),
      ultimaConexion: serverTimestamp(),
      emailVerificado: false,
      cursosInscritos: [],
      configuraciones: {
        notificaciones: true,
        tema: "claro",
        idioma: "es"
      }
    };

    await setDoc(userRef, documentoUsuario);
    console.log("✅ Usuario creado en Firestore:", uid);
    return true;
  } catch (error) {
    console.error("❌ Error al crear documento:", error);
    throw error;
  }
}

// ====================================
// ACTUALIZAR ÚLTIMA CONEXIÓN
// ====================================
async function actualizarUltimaConexion(uid) {
  try {
    const userRef = doc(db, "usuarios", uid);
    await setDoc(userRef, {
      ultimaConexion: serverTimestamp()
    }, { merge: true });
  } catch (error) {
    console.error("Error al actualizar última conexión:", error);
  }
}

// ====================================
// OBTENER DATOS DEL USUARIO
// ====================================
async function obtenerDatosUsuario(uid) {
  try {
    const userRef = doc(db, "usuarios", uid);
    const userSnap = await getDoc(userRef);
    
    if (userSnap.exists()) {
      return userSnap.data();
    } else {
      console.log("No se encontró el documento del usuario");
      return null;
    }
  } catch (error) {
    console.error("Error al obtener datos:", error);
    return null;
  }
}

// ====================================
// EVENTOS DEL DOM
// ====================================
document.addEventListener('DOMContentLoaded', () => {
  
  // ====================================
  // REGISTRO DE USUARIOS
  // ====================================
  const registerForm = document.getElementById('registerForm');
  
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const nombre = e.target.querySelector('input[placeholder="Nombre Completo"]').value.trim();
      const email = document.getElementById('regUsername').value.trim();
      const password = document.getElementById('regPassword').value;

      if (!nombre || nombre.length < 3) {
        showToast('El nombre debe tener al menos 3 caracteres', 'error');
        return;
      }

      try {
        showToast('Creando tu cuenta...', 'info', 'Procesando');
        
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await updateProfile(user, {
          displayName: nombre
        });

        await crearDocumentoUsuario(user.uid, {
          email: email,
          nombre: nombre
        });

        // ✅ CERRAR SESIÓN DESPUÉS DEL REGISTRO
        await signOut(auth);

        showToast('Cuenta creada correctamente. Ahora puedes iniciar sesión.', 'success', '¡Registro exitoso!');
        
        setTimeout(() => {
          toggleForm();
          e.target.reset();
        }, 2000);

      } catch (error) {
        console.error("Error en registro:", error);
        
        let mensajeError = 'Error al crear la cuenta';
        
        switch (error.code) {
          case 'auth/email-already-in-use':
            mensajeError = 'Este correo ya está registrado';
            break;
          case 'auth/invalid-email':
            mensajeError = 'Correo electrónico inválido';
            break;
          case 'auth/weak-password':
            mensajeError = 'La contraseña debe tener al menos 8 caracteres';
            break;
          case 'auth/network-request-failed':
            mensajeError = 'Error de conexión. Verifica tu internet';
            break;
        }
        
        showToast(mensajeError, 'error', 'Error en registro');
      }
    });
  }

  // ====================================
  // LOGIN CON EMAIL
  // ====================================
  const loginForm = document.getElementById('loginForm');
  
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      
      const email = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;

      try {
        showToast('Iniciando sesión...', 'info');
        
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        await actualizarUltimaConexion(user.uid);

        const datosUsuario = await obtenerDatosUsuario(user.uid);

        showToast(`¡Bienvenido, ${datosUsuario?.nombre || user.displayName}!`, 'success', '¡Éxito!');
        
        setTimeout(() => {
          window.location.href = "../index.html";
        }, 1500);

      } catch (error) {
        console.error("Error en login:", error);
        
        let mensajeError = 'Error al iniciar sesión';
        
        switch (error.code) {
          case 'auth/invalid-credential':
          case 'auth/user-not-found':
          case 'auth/wrong-password':
            mensajeError = 'Credenciales incorrectas o usuario no registrado';
            break;
          case 'auth/too-many-requests':
            mensajeError = 'Demasiados intentos. Intenta más tarde';
            break;
          case 'auth/network-request-failed':
            mensajeError = 'Error de conexión. Verifica tu internet';
            break;
        }
        
        showToast(mensajeError, 'error', 'Error de autenticación');
      }
    });
  }

  // ====================================
  // LOGIN CON GOOGLE
  // ====================================
  const googleBtn = document.getElementById('googleLoginBtn');
  
  if (googleBtn) {
    googleBtn.addEventListener('click', async () => {
      try {
        showToast('Conectando con Google...', 'info');
        
        const result = await signInWithPopup(auth, provider);
        const user = result.user;

        const datosExistentes = await obtenerDatosUsuario(user.uid);

        if (!datosExistentes) {
          await crearDocumentoUsuario(user.uid, {
            email: user.email,
            nombre: user.displayName,
            fotoPerfil: user.photoURL
          });
        } else {
          await actualizarUltimaConexion(user.uid);
        }

        const datosUsuario = await obtenerDatosUsuario(user.uid);

        showToast(`¡Bienvenido, ${user.displayName}!`, 'success', 'Inicio con Google exitoso');
        
        setTimeout(() => {
          window.location.href = "../index.html";
        }, 1500);

      } catch (error) {
        console.error("Error con Google:", error);
        
        let mensajeError = 'Error al iniciar sesión con Google';
        
        if (error.code === 'auth/popup-closed-by-user') {
          mensajeError = 'Ventana cerrada. Intenta nuevamente';
        } else if (error.code === 'auth/network-request-failed') {
          mensajeError = 'Error de conexión. Verifica tu internet';
        }
        
        showToast(mensajeError, 'error', 'Error');
      }
    });
  }
});