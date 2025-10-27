// ====================================
// FIREBASE CONFIG - CONFIGURACIÓN GLOBAL
// Archivo: js/firebase-config.js
// ====================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js";

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyCP0TU9voo--R5Iq8LXTv3ZcBJv8jy48Zk",
  authDomain: "aula360-94e7f.firebaseapp.com",
  projectId: "aula360-94e7f",
  storageBucket: "aula360-94e7f.firebasestorage.app",
  messagingSenderId: "207076268973",
  appId: "1:207076268973:web:313fcdeea8d611af771f24",
  measurementId: "G-TWQV24KZJ2"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Exportar para usar en otros archivos
export { app, auth, db };