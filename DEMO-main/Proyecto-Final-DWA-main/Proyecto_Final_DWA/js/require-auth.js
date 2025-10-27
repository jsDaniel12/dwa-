// ====================================
// REQUIRE AUTH - MIDDLEWARE
// Archivo: js/require-auth.js
// USO: Proteger páginas que requieren autenticación
// ====================================

import userSession from './user-session.js';

// ====================================
// FUNCIÓN: Requerir Autenticación
// ====================================
async function requireAuth(options = {}) {
  const {
    redirectTo = '../vistas/login.html',
    requiredRole = null,
    onSuccess = null,
    onError = null
  } = options;

  try {
    // Inicializar sesión
    await userSession.init();

    // Verificar si está autenticado
    if (!userSession.isAuthenticated()) {
      console.log('❌ Usuario no autenticado - Redirigiendo al login');
      window.location.href = redirectTo;
      return false;
    }

    // Verificar rol si es requerido
    if (requiredRole) {
      const userRole = userSession.getRole();
      
      if (userRole !== requiredRole) {
        console.log(`❌ Acceso denegado - Se requiere rol: ${requiredRole}`);
        if (onError) onError({ type: 'role', required: requiredRole, actual: userRole });
        window.location.href = '../index.html';
        return false;
      }
    }

    // Actualizar última conexión
    await userSession.updateLastConnection();

    // Callback de éxito
    if (onSuccess) onSuccess(userSession.getAllData());

    console.log('✅ Autenticación verificada');
    return true;

  } catch (error) {
    console.error('❌ Error en verificación de autenticación:', error);
    window.location.href = redirectTo;
    return false;
  }
}

// ====================================
// FUNCIÓN: Requerir rol de Admin
// ====================================
async function requireAdmin(redirectTo = '../index.html') {
  return requireAuth({
    redirectTo,
    requiredRole: 'admin',
    onError: ({ actual }) => {
      alert(`Acceso denegado. Se requiere rol de administrador. Tu rol: ${actual}`);
    }
  });
}

// ====================================
// FUNCIÓN: Requerir rol de Estudiante
// ====================================
async function requireStudent(redirectTo = '../index.html') {
  return requireAuth({
    redirectTo,
    requiredRole: 'estudiante'
  });
}

// ====================================
// EXPORTAR FUNCIONES
// ====================================
export { requireAuth, requireAdmin, requireStudent };
export default requireAuth;