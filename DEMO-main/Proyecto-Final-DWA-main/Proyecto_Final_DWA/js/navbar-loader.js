// === navbar-loader.js ===
// Este archivo maneja la carga del navbar y la autenticación

// Cargar el navbar dinámicamente
fetch('../vistas/navbar.html')
  .then(res => res.text())
  .then(html => {
    document.getElementById('navbar-placeholder').innerHTML = html;
    
    // Esperar un poco para que el HTML se renderice completamente
    setTimeout(() => {
      inicializarNavbarConFirebase();
    }, 100);
  })
  .catch(err => console.error('Error al cargar el navbar:', err));

function inicializarNavbarConFirebase() {
  // Importar Firebase
  import('https://www.gstatic.com/firebasejs/10.14.0/firebase-app.js')
    .then(({ initializeApp }) => {
      return import('https://www.gstatic.com/firebasejs/10.14.0/firebase-auth.js')
        .then(({ getAuth, onAuthStateChanged, signOut }) => {
          return import('https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js')
            .then(({ getFirestore, doc, getDoc }) => {
              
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

              // Obtener elementos del DOM
              const loginLink = document.getElementById('loginLink');
              const userIconContainer = document.getElementById('userIconContainer');

              console.log('🔍 Elementos encontrados:', {
                loginLink: !!loginLink,
                userIconContainer: !!userIconContainer
              });

              // Función para obtener datos del usuario desde Firestore
              async function obtenerDatosUsuario(uid) {
                try {
                  const userRef = doc(db, "usuarios", uid);
                  const userSnap = await getDoc(userRef);
                  
                  if (userSnap.exists()) {
                    return userSnap.data();
                  }
                  return null;
                } catch (error) {
                  console.error("❌ Error al obtener datos del usuario:", error);
                  return null;
                }
              }

              // Escuchar cambios en el estado de autenticación
              onAuthStateChanged(auth, async (user) => {
                console.log('🔐 Estado de autenticación:', user ? 'LOGUEADO' : 'NO LOGUEADO');
                
                if (user) {
                  // ========== USUARIO AUTENTICADO ==========
                  console.log('✅ Usuario detectado:', user.email);
                  
                  // Obtener datos del usuario desde Firestore
                  const datosUsuario = await obtenerDatosUsuario(user.uid);
                  const nombreUsuario = datosUsuario?.nombre || user.displayName || user.email.split('@')[0];
                  
                  console.log('👤 Nombre del usuario:', nombreUsuario);
                  
                  // Ocultar el link de LOGIN
                  if (loginLink) {
                    loginLink.style.display = 'none';
                    console.log('🔒 Link de LOGIN ocultado');
                  }
                  
                  // Mostrar dropdown con el nombre del usuario
                  if (userIconContainer) {
                    userIconContainer.innerHTML = `
                      <div class="dropdown">
                        <button class="btn btn-sm btn-outline-light dropdown-toggle" id="userDropdown" data-bs-toggle="dropdown" aria-expanded="false">
                          <i class="bi bi-person-circle"></i> ${nombreUsuario}
                        </button>
                        <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="userDropdown">
                          <li><a class="dropdown-item" href="../vistas/perfil.html">
                            <i class="bi bi-person"></i> Mi Perfil
                          </a></li>
                          <li><a class="dropdown-item" href="../vistas/menu.html">
                            <i class="bi bi-book"></i> Mis Cursos
                          </a></li>
                          <li><hr class="dropdown-divider"></li>
                          <li><button class="dropdown-item text-danger" id="logoutBtn">
                            <i class="bi bi-box-arrow-right"></i> Cerrar Sesión
                          </button></li>
                        </ul>
                      </div>
                    `;
                    
                    console.log('✅ Dropdown de usuario creado');

                    // Evento del botón de cerrar sesión
                    const logoutBtn = document.getElementById('logoutBtn');
                    if (logoutBtn) {
                      logoutBtn.addEventListener('click', async () => {
                        try {
                          console.log('🚪 Cerrando sesión...');
                          await signOut(auth);
                          console.log('✅ Sesión cerrada exitosamente');
                          window.location.href = '../index.html';
                        } catch (error) {
                          console.error('❌ Error al cerrar sesión:', error);
                          alert('Error al cerrar sesión. Por favor, intenta nuevamente.');
                        }
                      });
                    }
                  }

                } else {
                  // ========== USUARIO NO AUTENTICADO ==========
                  console.log('❌ No hay usuario autenticado');
                  
                  // Mostrar el link de LOGIN
                  if (loginLink) {
                    loginLink.style.display = 'inline-block';
                    console.log('🔓 Link de LOGIN mostrado');
                  }
                  
                  // Limpiar el contenedor del usuario
                  if (userIconContainer) {
                    userIconContainer.innerHTML = '';
                    console.log('🧹 Contenedor de usuario limpiado');
                  }
                }
              });

              console.log('✅ Sistema de autenticación del navbar inicializado');
            });
        });
    })
    .catch(error => {
      console.error('❌ Error crítico al inicializar Firebase en navbar:', error);
    });
}