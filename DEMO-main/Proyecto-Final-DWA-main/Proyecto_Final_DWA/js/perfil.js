// js/perfil.js
import { db } from './firebase-config.js';
import userSession from './user-session.js';
import requireAuth from './require-auth.js';
import {
  doc,
  setDoc,
  serverTimestamp,
  collection,
  getDocs,
  orderBy,
  limit,
  where,
} from 'https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js';

(async function init() {
  // Protege la página (redirige al login si no hay sesión)
  const ok = await requireAuth();
  if (!ok) return;

  // Datos de sesión
  await userSession.init(); // asegura que userSession esté cargado
  const uid    = userSession.getUID();
  const nombre = userSession.getName()  || 'Usuario';
  const email  = userSession.getEmail() || '';
  const puntos = userSession.getPoints() || 0;
  const medallas = userSession.getMedals() || [];
  const progreso = userSession.getProgress() || {}; // {cursoId: {titulo, completadas, total}}

  // 1) Persistir / fusionar datos SIEMPRE al entrar al perfil (puedes editar contenido aquí)
  await saveUserData(uid, {
    // Si ya existen en Firestore, merge mantendrá lo existente y actualizará lo nuevo
    nombre,
    email,
    rol: userSession.getRole() || 'estudiante',
    puntos: puntos || 1250,
    medallas: medallas.length ? medallas : [
      { nombre: 'Primer curso', icon: '🏁', color: '#6B0F1A', descripcion: 'Completaste tu primer curso' },
      { nombre: 'Constancia',   icon: '🎖️' }
    ],
    progreso: Object.keys(progreso).length ? progreso : {
      'js-basico':     { titulo: 'Fundamentos de JavaScript', completadas: 18, total: 24 },
      'web-fullstack': { titulo: 'Desarrollo Web Full Stack', completadas: 12, total: 40 },
      'sql':           { titulo: 'Bases de Datos y SQL',      completadas: 20, total: 20 }
    }
  });

  // 2) Render UI
  renderHeader(nombre, email, puntos, (medallas?.length || 0));
  renderMedals(medallas);
  renderCourses(progreso);
  renderOverallProgress(progreso);
  await renderRanking(uid, puntos);

  // 3) Marca última conexión (opcional si ya lo haces en requireAuth)
  await userSession.updateLastConnection();
})();

/* ============================
   GUARDAR / ACTUALIZAR DATOS
   ============================ */
async function saveUserData(uid, data = {}) {
  try {
    const userRef = doc(db, 'usuarios', uid);

    const defaultData = {
      nombre: 'Usuario sin nombre',
      email: '',
      rol: 'estudiante',
      puntos: 0,
      medallas: [],
      progreso: {},
      ultimaConexion: serverTimestamp()
    };

    const merged = { ...defaultData, ...data };
    await setDoc(userRef, merged, { merge: true });
    console.log('✅ Datos del usuario actualizados en Firestore:', merged);
    return true;
  } catch (error) {
    console.error('❌ Error al guardar datos del usuario:', error);
    return false;
  }
}

/* ============================
   RENDER: HEADER
   ============================ */
function initialsFromName(name = 'U S') {
  const parts = String(name).trim().split(/\s+/).slice(0, 2);
  return parts.map(p => p[0]?.toUpperCase() || '').join('') || 'US';
}

function renderHeader(nombre, email, puntos, medalCount) {
  const avatar = document.getElementById('avatar');
  const userName = document.getElementById('userName');
  const userEmail = document.getElementById('userEmail');
  const points = document.getElementById('points');
  const medalCounter = document.getElementById('medalCount');

  if (avatar) avatar.textContent = initialsFromName(nombre);
  if (userName) userName.textContent = nombre;
  if (userEmail) userEmail.textContent = email || '';
  if (points) points.textContent = Number(puntos || 0);
  if (medalCounter) medalCounter.textContent = Number(medalCount || 0);
}

/* ============================
   RENDER: MEDALLAS
   ============================ */
function renderMedals(medallas) {
  const grid = document.getElementById('medalsGrid');
  const empty = document.getElementById('medalsEmpty');
  if (!grid) return;

  grid.innerHTML = '';
  if (!medallas || medallas.length === 0) {
    if (empty) empty.style.display = 'inline';
    return;
  }
  if (empty) empty.style.display = 'none';

  medallas.forEach(m => {
    const el = document.createElement('div');
    el.className = 'medal';
    el.innerHTML = `
      <div class="icon" style="${m.color ? `border-color:${m.color};color:${m.color}` : ''}">
        ${m.icon ? m.icon : '★'}
      </div>
      <div class="fw-semibold">${m.nombre || 'Medalla'}</div>
      ${m.descripcion ? `<div class="small opacity-75">${m.descripcion}</div>` : ''}
    `;
    grid.appendChild(el);
  });
}

/* ============================
   RENDER: CURSOS
   ============================ */
function pct(completed, total) {
  if (!total || total <= 0) return 0;
  return Math.min(100, Math.round((completed / total) * 100));
}

function renderCourses(progreso) {
  const inProgressList = document.getElementById('inProgressList');
  const completedList = document.getElementById('completedList');
  const noIn = document.getElementById('noInProgress');
  const noDone = document.getElementById('noCompleted');

  if (!inProgressList || !completedList) return;

  inProgressList.innerHTML = '';
  completedList.innerHTML = '';

  const entries = Object.entries(progreso || {});
  if (entries.length === 0) {
    if (noIn) noIn.style.display = 'block';
    if (noDone) noDone.style.display = 'block';
    return;
  }

  let anyIn = false, anyDone = false;

  for (const [id, c] of entries) {
    const title = c.titulo || `Curso ${id}`;
    const comp = Number(c.completadas || 0);
    const tot = Number(c.total || 0);
    const p = pct(comp, tot);

    const card = document.createElement('div');
    card.className = 'course';
    card.innerHTML = `
      <div class="d-flex justify-content-between align-items-start">
        <div>
          <h6 class="course-title">${title}</h6>
          <div class="course-sub">${comp}/${tot} lecciones</div>
        </div>
        ${p === 100 ? `<span class="badge text-bg-light badge-complete">Completado</span>` : ''}
      </div>
      <div class="progress mt-2">
        <div class="progress-bar" role="progressbar" style="width:${p}%"></div>
      </div>
      <div class="small mt-1">${p}%</div>
    `;

    if (p === 100) {
      completedList.appendChild(card);
      anyDone = true;
    } else {
      inProgressList.appendChild(card);
      anyIn = true;
    }
  }

  if (noIn) noIn.style.display = anyIn ? 'none' : 'block';
  if (noDone) noDone.style.display = anyDone ? 'none' : 'block';
}

/* ============================
   RENDER: PROGRESO GLOBAL
   ============================ */
function renderOverallProgress(progreso) {
  const overallBar = document.getElementById('overallBar');
  const overallPct = document.getElementById('overallPct');
  if (!overallBar || !overallPct) return;

  const entries = Object.values(progreso || {});
  let sumC = 0, sumT = 0;
  for (const c of entries) {
    sumC += Number(c.completadas || 0);
    sumT += Number(c.total || 0);
  }
  const p = pct(sumC, sumT);
  overallBar.style.width = `${p}%`;
  overallPct.textContent = `${p}%`;
}

/* ============================
   RENDER: RANKING
   ============================ */
async function renderRanking(currentUid, currentPoints) {
  const tbody = document.getElementById('rankingTable');
  if (!tbody) return;
  tbody.innerHTML = '';

  // Top 10 por puntos
  const q = await getDocs(
    (orderBy, limit) && // evita tree-shaking agresivo en algunos bundlers
    (collection(db, 'usuarios'), queryTop())
  );

  let pos = 1;
  q.forEach(docu => {
    const d = docu.data();
    const isMe = (docu.id === currentUid);
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${pos}</td>
      <td>${isMe ? '<strong>Yo</strong>' : (d.nombre || (d.email?.split('@')[0] ?? 'Usuario'))}</td>
      <td class="text-end">${Number(d.puntos || 0)}</td>
    `;
    if (isMe) tr.style.fontWeight = '700';
    tbody.appendChild(tr);
    pos++;
  });

  // Calcular rank del usuario (usuarios con más puntos + 1)
  const greaterQ = await getDocs(
    (where) && (collection(db, 'usuarios'), queryGreater(Number(currentPoints || 0)))
  );
  const rank = (greaterQ.size || 0) + 1;
  const rankEl = document.getElementById('rank');
  if (rankEl) rankEl.textContent = rank;

  // Helpers locales para queries (evitan repetir parámetros)
  function queryTop() {
    return (orderBy && limit) ? (
      // ordenar por puntos desc, limitar a 10
      (orderBy('puntos', 'desc'), limit(10))
    ) : null;
  }
  function queryGreater(points) {
    return where('puntos', '>', points);
  }
}
