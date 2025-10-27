// js/quiz.js
// - Seed automático si no existe quizzes/{leccionId}
// - Render con radios, validación inmediata, puntaje total
// - Guarda resultado en usuarios/{uid}/quizzes/{leccionId}

import requireAuth from './require-auth.js';
import userSession from './user-session.js';
import { db } from './firebase-config.js';
import {
  doc, getDoc, setDoc, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.14.0/firebase-firestore.js';

/* ============== Util DOM ============== */
const $ = (id)=>document.getElementById(id);
const refs = {
  lessonLabel: $('lessonLabel'),
  answered: $('answered'),
  total: $('total'),
  score: $('score'),
  questions: $('questions'),
  empty: $('emptyState'),
  btnFinish: $('btnFinish'),
};

/* ============== Estado ============== */
let QUIZ = { titulo:'', preguntas:[] };
let answers = [];     // índice elegido o null
let correctCount = 0; // acumulado correcto

/* ============== Seed por defecto ============== */
function defaultQuiz(leccionId = 'demo-1'){
  // Ajusta el contenido si quieres otro banco por lección
  const bank = {
    'demo-1': {
      titulo: 'Fundamentos de JS — Quiz',
      preguntas: [
        { texto: '¿Cuál NO es un tipo primitivo en JavaScript?', opciones: ['string','number','boolean','array'], correcta: 3 },
        { texto: '¿Qué imprime console.log(typeof null)?', opciones: ['"null"','"object"','"undefined"','"number"'], correcta: 1 },
        { texto: '¿Qué método agrega un elemento al final de un array?', opciones: ['push()','unshift()','pop()','shift()'], correcta: 0 }
      ]
    }
  };
  return bank[leccionId] || {
    titulo: `Quiz — ${leccionId}`,
    preguntas: [
      { texto: 'Pregunta de ejemplo 1', opciones: ['Opción A','Opción B','Opción C','Opción D'], correcta: 0 },
      { texto: 'Pregunta de ejemplo 2', opciones: ['Opción A','Opción B'], correcta: 1 }
    ]
  };
}

/* ============== Init ============== */
(async function init(){
  // Protección y sesión
  const ok = await requireAuth();
  if(!ok) return;

  await userSession.init?.();
  const uid = userSession.getUID();

  // Obtener lección de la URL (?leccion=algo)
  const params = new URLSearchParams(location.search);
  const leccionId = params.get('leccion') || 'demo-1';
  if (refs.lessonLabel) refs.lessonLabel.textContent = leccionId;

  // 1) Intentar leer quizzes/{leccionId}
  const quizRef = doc(db, 'quizzes', leccionId);
  let snap = await getDoc(quizRef);

  // 2) Si no existe, crear con seed por defecto
  if (!snap.exists()) {
    const seed = defaultQuiz(leccionId);
    await setDoc(quizRef, { leccionId, ...seed }, { merge: true });
    snap = await getDoc(quizRef);
  }

  // 3) Usar datos y renderizar
  const data = snap.data() || {};
  QUIZ = {
    titulo: data.titulo || '',
    preguntas: Array.isArray(data.preguntas) ? data.preguntas : []
  };

  answers = Array(QUIZ.preguntas.length).fill(null);
  if (refs.total) refs.total.textContent = String(QUIZ.preguntas.length);

  if(QUIZ.preguntas.length === 0){
    if (refs.empty) refs.empty.style.display = 'block';
    if (refs.btnFinish) refs.btnFinish.disabled = true;
    return;
  }

  renderQuestions(QUIZ);
  updateHeader();

  // 4) Guardar puntaje
  if (refs.btnFinish) {
    refs.btnFinish.addEventListener('click', async ()=>{
      const puntaje = correctCount;
      const total = QUIZ.preguntas.length;
      await saveScore(uid, leccionId, puntaje, total);
      refs.btnFinish.textContent = '¡Puntaje guardado!';
      refs.btnFinish.disabled = true;
    });
  }
})();

/* ============== Guardado de puntaje ============== */
async function saveScore(uid, leccionId, puntaje, total){
  const ref = doc(db, 'usuarios', uid, 'quizzes', leccionId);
  await setDoc(ref, {
    puntaje,
    total,
    porcentaje: total>0 ? Math.round((puntaje/total)*100) : 0,
    actualizadoEn: serverTimestamp()
  }, { merge: true });
}

/* ============== Render / Interacción ============== */
function renderQuestions(quiz){
  if (!refs.questions) return;
  refs.questions.innerHTML = '';

  quiz.preguntas.forEach((q,qi)=>{
    const card = document.createElement('div');
    card.className = 'q-card';
    card.innerHTML = `
      <div class="mb-2">
        <div class="q-title">${qi+1}. ${escapeHtml(q.texto||'Pregunta')}</div>
        ${q.sub ? `<div class="q-sub">${escapeHtml(q.sub)}</div>` : ''}
      </div>
      <div class="vstack gap-2" id="opts-${qi}"></div>
      <div class="mt-2" id="fb-${qi}"></div>
    `;
    refs.questions.appendChild(card);

    const wrap = card.querySelector(`#opts-${qi}`);
    (q.opciones||[]).forEach((opt,oi)=>{
      const row = document.createElement('label');
      row.className = 'option';
      row.innerHTML = `
        <input class="form-check-input" type="radio" name="q${qi}" value="${oi}">
        <span>${escapeHtml(opt)}</span>
      `;
      wrap.appendChild(row);
      row.querySelector('input').addEventListener('change', ()=>onSelect(qi, oi));
    });
  });
}

function onSelect(qIndex, optionIndex){
  const q = QUIZ.preguntas[qIndex];
  const correct = Number(q.correcta) === Number(optionIndex);

  // bloquear grupo y marcar estilo
  const wrap = document.getElementById(`opts-${qIndex}`);
  const rows = wrap?.querySelectorAll('.option') ?? [];
  rows.forEach((row,i)=>{
    row.classList.add('disabled');
    if (i===optionIndex) row.classList.add(correct ? 'correct' : 'incorrect');
  });

  // feedback inmediato
  const fb = document.getElementById(`fb-${qIndex}`);
  if (fb) {
    fb.innerHTML = correct
      ? `<span class="badge text-bg-success badge-correct">Correcto</span>`
      : `<span class="badge text-bg-danger badge-incorrect">Incorrecto</span>`;
  }

  // actualizar estado y header
  if (answers[qIndex] === null){
    answers[qIndex] = optionIndex;
    if (correct) correctCount++;
    updateHeader();
  }

  // habilitar finalizar si todas respondidas
  if (answers.every(a=>a!==null) && refs.btnFinish){
    refs.btnFinish.disabled = false;
  }
}

function updateHeader(){
  const answered = answers.filter(a=>a!==null).length;
  if (refs.answered) refs.answered.textContent = String(answered);
  if (refs.score) refs.score.textContent = String(correctCount);
}

/* ============== Util ============== */
function escapeHtml(str=''){
  return String(str).replace(/[&<>"']/g, s=>({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;', "'":'&#39;'
  })[s]);
}
