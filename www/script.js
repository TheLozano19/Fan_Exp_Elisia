const SUPABASE_URL = 'https://erfrkhrllovjspmsfcld.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_TBKGTxt4WLRcX9SI6-pZVA_ZRDClr2C';

const supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let currentUser = null;
let chartsInitialized = false;

// =========================================================
// DATOS DINÁMICOS DE EVENTOS (CARRUSEL SUPERIOR ESTILO NFL)
// Prioridad automática: 1. En Vivo -> 2. Próximos -> 3. Final
// =========================================================
const teamEventsData = [
  {
    id: 'ev-live-1',
    status: 'live', // 'live' | 'upcoming' | 'final'
    statusLabel: 'EN VIVO • 3Q',
    week: 'Semana 7',
    homeTeam: 'Red Wolves',
    awayTeam: 'Borregos',
    homeScore: '14',
    awayScore: '10',
    footerText: 'Campo Principal • 06:42 3er Cuarto',
    description: 'Duelo divisional intenso. La defensiva de Red Wolves acaba de frenar en 4ta oportunidad.',
    targetScreen: 'stats-screen',
    targetBtnText: 'Ver Estadísticas del Equipo'
  },
  {
    id: 'ev-next-1',
    status: 'upcoming',
    statusLabel: 'PRÓXIMO',
    week: 'Semana 8',
    homeTeam: 'Red Wolves',
    awayTeam: 'Águilas Blancas',
    homeScore: '-',
    awayScore: '-',
    footerText: 'Sábado • 13:00 HRS • Estadio Local',
    description: 'Prepárate para el siguiente encuentro en casa. ¡Participa en la trivia previa al kickoff!',
    targetScreen: 'roster-screen',
    targetBtnText: 'Revisar Roster Oficial'
  },
  {
    id: 'ev-next-2',
    status: 'upcoming',
    statusLabel: 'PRÓXIMO',
    week: 'Semana 9',
    homeTeam: 'Leones',
    awayTeam: 'Red Wolves',
    homeScore: '-',
    awayScore: '-',
    footerText: 'Sábado • 15:00 HRS • Visita',
    description: 'Cierre de temporada regular fuera de casa.',
    targetScreen: 'roster-screen',
    targetBtnText: 'Ver Jugadores Clave'
  },
  {
    id: 'ev-final-4',
    status: 'final',
    statusLabel: 'FINAL',
    week: 'Jornada 4',
    homeTeam: 'Red Wolves',
    awayTeam: 'Potros',
    homeScore: '16',
    awayScore: '13',
    footerText: 'Finalizado • Galería disponible',
    description: 'Gran victoria en casa con destacada actuación terrestre de Moisés Díaz (#20).',
    targetScreen: 'photos-screen',
    targetBtnText: 'Ver Fotos Jornada 4'
  },
  {
    id: 'ev-final-2',
    status: 'final',
    statusLabel: 'FINAL',
    week: 'Jornada 2',
    homeTeam: 'Pumas',
    awayTeam: 'Red Wolves',
    homeScore: '14',
    awayScore: '7',
    footerText: 'Finalizado • Galería disponible',
    description: 'Revive las mejores postales fotográficas de la Jornada 2.',
    targetScreen: 'photos-screen',
    targetBtnText: 'Ver Fotos Jornada 2'
  }
];

function renderEventsCarousel(eventsList = teamEventsData) {
  const carousel = document.getElementById('events-carousel');
  if (!carousel) return;

  // Ordenar: En vivo (1) -> Próximos (2) -> Finalizados (3)
  const priorityMap = { live: 1, upcoming: 2, final: 3 };
  const sortedEvents = [...eventsList].sort((a, b) => {
    return (priorityMap[a.status] || 99) - (priorityMap[b.status] || 99);
  });

  carousel.innerHTML = '';

  sortedEvents.forEach(ev => {
    const card = document.createElement('div');
    card.className = `event-card ${ev.status === 'live' ? 'is-live' : ''} ${ev.status === 'upcoming' ? 'is-upcoming' : ''}`;
    card.onclick = () => openEventModal(ev);

    const liveDotHtml = ev.status === 'live' ? '<span class="live-dot"></span>' : '';

    card.innerHTML = `
      <div class="event-card-top">
        <span class="ev-badge ${ev.status}">${liveDotHtml}${ev.statusLabel}</span>
        <span class="ev-week">${ev.week}</span>
      </div>
      <div class="ev-matchup">
        <div class="ev-team-row ${ev.homeTeam.includes('Red Wolves') ? 'highlight-team' : ''}">
          <span>${ev.homeTeam}</span>
          <span class="ev-score-val">${ev.homeScore}</span>
        </div>
        <div class="ev-team-row ${ev.awayTeam.includes('Red Wolves') ? 'highlight-team' : ''}">
          <span>${ev.awayTeam}</span>
          <span class="ev-score-val">${ev.awayScore}</span>
        </div>
      </div>
      <div class="ev-footer-time">${ev.footerText}</div>
    `;

    carousel.appendChild(card);
  });
}

function openEventModal(ev) {
  const modal = document.getElementById('event-modal');
  if (!modal) return;

  document.getElementById('ev-modal-status').textContent = `${ev.statusLabel} • ${ev.week}`;
  document.getElementById('ev-modal-title').textContent = `${ev.homeTeam} vs ${ev.awayTeam}`;
  document.getElementById('ev-modal-meta').textContent = ev.footerText;
  document.getElementById('ev-modal-score').textContent =
    ev.status === 'upcoming' ? 'VS' : `${ev.homeScore} - ${ev.awayScore}`;
  document.getElementById('ev-modal-desc').textContent = ev.description;

  const actionBtn = document.getElementById('ev-modal-action-btn');
  actionBtn.textContent = ev.targetBtnText || 'Continuar';
  actionBtn.onclick = () => {
    closeEventModal();
    showScreen(ev.targetScreen || 'stats-screen');
  };

  modal.classList.remove('hidden');
}

function closeEventModal(event) {
  if (event && event.target && event.target.id !== 'event-modal') return;
  document.getElementById('event-modal').classList.add('hidden');
}

// =========================================================
// INICIALIZACIÓN Y GESTIÓN DE SESIÓN
// =========================================================
document.addEventListener('DOMContentLoaded', () => {
  // Renderizar el carrusel superior de eventos ordenado
  renderEventsCarousel();

  const savedUser = localStorage.getItem('rw_user');
  const savedCompleted = localStorage.getItem('rw_completed');
  const savedScore = localStorage.getItem('rw_score');

  if (savedUser) {
    currentUser = JSON.parse(savedUser);
    updateUserUI();

    if (savedCompleted === 'true') {
      score = parseInt(savedScore || '0', 10);
      const maxPossibleScore = TOTAL_QUESTIONS * MAX_POINTS_PER_QUESTION;
      document.getElementById('score-text').textContent = `Obtuviste ${score} de ${maxPossibleScore} puntos posibles.`;
      showScreen('result-screen');
    } else {
      document.getElementById('welcome-message').textContent = `Hola de nuevo, ${currentUser.name}. ¡Demuestra tus conocimientos!`;
      showScreen('start-screen');
    }
  } else {
    showScreen('auth-screen');
  }
});

function updateUserUI() {
  const headerBadge = document.getElementById('header-user-badge');
  const profileName = document.getElementById('profile-name-display');
  const profileEmail = document.getElementById('profile-email-display');

  if (currentUser) {
    if (headerBadge) {
      headerBadge.textContent = currentUser.name;
      headerBadge.classList.remove('hidden');
    }
    if (profileName) profileName.textContent = currentUser.name;
    if (profileEmail) profileEmail.textContent = currentUser.email;
  } else {
    if (headerBadge) headerBadge.classList.add('hidden');
    if (profileName) profileName.textContent = 'Aficionado Red Wolves';
    if (profileEmail) profileEmail.textContent = 'Sin registro activo';
  }
}

// Control de pantallas (SPA móvil)
function showScreen(screenId) {
  const screens = [
    'auth-screen',
    'start-screen',
    'quiz-screen',
    'result-screen',
    'photos-screen',
    'stats-screen',
    'roster-screen',
    'more-screen'
  ];

  screens.forEach(id => {
    const screen = document.getElementById(id);
    if (screen) {
      screen.classList.add('hidden');
    }
  });

  const targetScreen = document.getElementById(screenId);
  if (targetScreen) {
    targetScreen.classList.remove('hidden');
  }

  // Controlar visibilidad de la barra inferior (ocultar en Login y durante Quiz activo)
  const bottomNav = document.getElementById('bottom-nav');
  if (bottomNav) {
    if (screenId === 'auth-screen' || screenId === 'quiz-screen') {
      bottomNav.classList.add('hidden');
    } else {
      bottomNav.classList.remove('hidden');
    }
  }

  // Actualizar pestaña activa en la barra inferior
  updateBottomNavActive(screenId);

  // Volver arriba suavemente al cambiar de pestaña en móvil
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Renderizar gráficas cuando se ingrese a estadísticas
  if (screenId === 'stats-screen' && !chartsInitialized) {
    initRadarCharts();
    chartsInitialized = true;
  }

  // Pop-up de valoración automático tras ingresar a una sección por primera vez
  const optionScreens = ['photos-screen', 'stats-screen', 'roster-screen'];
  const feedbackShown = localStorage.getItem('rw_feedback_shown');

  if (optionScreens.includes(screenId) && !feedbackShown) {
    setTimeout(() => {
      openFeedbackModal();
      localStorage.setItem('rw_feedback_shown', 'true');
    }, 1000);
  }
}

function updateBottomNavActive(screenId) {
  const navItems = document.querySelectorAll('.nav-item');
  navItems.forEach(item => item.classList.remove('active'));

  const triviaScreens = ['start-screen', 'result-screen', 'quiz-screen'];
  const targetTab = triviaScreens.includes(screenId) ? 'trivia' : screenId;

  const activeBtn = document.querySelector(`.nav-item[data-tab="${targetTab}"]`);
  if (activeBtn) {
    activeBtn.classList.add('active');
  }
}

// Navegación inteligente para la pestaña Trivia del menú inferior
function navigateTriviaTab() {
  const savedCompleted = localStorage.getItem('rw_completed');
  if (savedCompleted === 'true') {
    showScreen('result-screen');
  } else {
    showScreen('start-screen');
  }
}

function handleRegister(event) {
  event.preventDefault();

  const name = document.getElementById('user-name').value.trim();
  const email = document.getElementById('user-email').value.trim();
  const social = document.getElementById('user-social').value.trim();

  currentUser = {
    name,
    email,
    social: social || 'N/A'
  };

  localStorage.setItem('rw_user', JSON.stringify(currentUser));
  updateUserUI();

  showScreen('start-screen');
  document.getElementById('welcome-message').textContent = `Hola, ${currentUser.name}. ¡Demuestra tus conocimientos!`;
}

function resetSession() {
  localStorage.removeItem('rw_user');
  localStorage.removeItem('rw_completed');
  localStorage.removeItem('rw_score');
  localStorage.removeItem('rw_feedback_shown');
  currentUser = null;
  updateUserUI();
  showScreen('auth-screen');
}

// =========================================================
// FILTROS DE ROSTER Y GALERÍA ESTILO APP NFL
// =========================================================
function filterRoster(position, btnElement) {
  document.querySelectorAll('#roster-screen .chip-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');

  const sections = document.querySelectorAll('.roster-section');
  sections.forEach(sec => {
    if (position === 'ALL' || sec.dataset.pos === position) {
      sec.classList.remove('hidden');
    } else {
      sec.classList.add('hidden');
    }
  });
}

function searchRoster(query) {
  const term = query.toLowerCase().trim();
  const sections = document.querySelectorAll('.roster-section');

  sections.forEach(section => {
    const cards = section.querySelectorAll('.player-card');
    let visibleCount = 0;

    cards.forEach(card => {
      const text = card.textContent.toLowerCase();
      if (text.includes(term)) {
        card.classList.remove('hidden');
        visibleCount++;
      } else {
        card.classList.add('hidden');
      }
    });

    if (visibleCount === 0 && term !== '') {
      section.classList.add('hidden');
    } else if (term !== '') {
      section.classList.remove('hidden');
    }
  });
}

function filterPhotos(jornada, btnElement) {
  document.querySelectorAll('#photos-screen .chip-btn').forEach(b => b.classList.remove('active'));
  if (btnElement) btnElement.classList.add('active');

  const groups = document.querySelectorAll('.gallery-group');
  groups.forEach(group => {
    if (jornada === 'all' || group.dataset.jornada === jornada) {
      group.classList.remove('hidden');
    } else {
      group.classList.add('hidden');
    }
  });
}

function openPhotoModal(src, caption) {
  const modal = document.getElementById('photo-modal');
  document.getElementById('lightbox-img').src = src;
  document.getElementById('lightbox-caption').textContent = caption;
  modal.classList.remove('hidden');
}

function closePhotoModal() {
  document.getElementById('photo-modal').classList.add('hidden');
}

// =========================================================
// BANCO DE PREGUNTAS Y MOTOR DE TRIVIA
// =========================================================
const questionBank = [
  { question: "¿Cuántos jugadores por equipo están en el campo al mismo tiempo durante una jugada?", options: ["10", "11", "12", "15"], correct: 1 },
  { question: "¿Cuántas oportunidades (downs) tiene la ofensiva para avanzar un mínimo de 10 yardas?", options: ["3", "5", "4", "6"], correct: 2 },
  { question: "¿Cuántos puntos vale un Touchdown (anotación)?", options: ["3 puntos", "6 puntos", "12 puntos", "8 puntos"], correct: 1 },
  { question: "¿Cómo se llama la posición del jugador encargada principalmente de lanzar el balón?", options: ["Running Back", "Wide Receiver", "Quarterback", "Tight End"], correct: 2 },
  { question: "¿Qué ocurre cuando un jugador defensivo atrapa un pase realizado por el Quarterback del equipo contrario?", options: ["Fumble", "Incompleto", "Safety", "Intercepción"], correct: 3 },
  { question: "¿Cuántos puntos otorga un Gol de Campo (Field Goal)?", options: ["2 puntos", "1 punto", "6 puntos", "3 puntos"], correct: 3 },
  { question: "¿Cuánto dura cada uno de los cuatro cuartos en un partido reglamentario de la NFL?", options: ["10 minutos", "12 minutos", "15 minutos", "20 minutos"], correct: 2 },
  { question: "¿Cómo se llama la línea imaginaria que separa a la ofensiva de la defensiva antes de que comience una jugada?", options: ["Línea de Touchback", "Línea de Ensayo", "Línea de Scrimmage ", "Línea de Goal"], correct: 2 },
  { question: "¿Cómo se llama el trofeo que se le entrega al campeón del Super Bowl?", options: ["Vince Lombardi", "Walter Payton", "Lamar Hunt", "George Halas"], correct: 0 },
  { question: "¿Cómo se llama la jugada en la que un jugador defensivo taclea al Quarterback detrás de la línea de scrimmage antes de que pase o corra?", options: ["Intercepción", "Sack", "Safety", "Fumble"], correct: 1 },
  { question: "¿Cuántos puntos vale una conversión de dos puntos (2-point conversion) tras un Touchdown?", options: ["1 punto", "2 puntos", "3 puntos", "6 puntos"], correct: 1 },
  { question: "¿Cómo se denomina la zona de 10 yardas en cada extremo del campo donde se anotan los Touchdowns?", options: ["Red Zone", "End Zone", "Neutral Zone", "Goal Zone"], correct: 1 },
  { question: "¿Cómo se llama la jugada en la que el balón se patea hacia adelante en cuarta oportunidad para entregar la posesión al rival?", options: ["Kickoff", "Punt (Despeje)", "Field Goal", "Onside Kick"], correct: 1 },
  { question: "¿Qué ocurre cuando a un jugador ofensivo se le cae el balón vivo antes de ser derribado y cualquier equipo puede recuperarlo?", options: ["Incompleto", "Intercepción", "Fumble", "Offside"], correct: 2 },
  { question: "¿Cuántos puntos consigue la defensiva al anotar un Safety (taclear al rival dentro de su propia zona de anotación)?", options: ["2 puntos", "3 puntos", "6 puntos", "1 punto"], correct: 0 },
  { question: "¿Cómo se le llama al pase largo y desesperado de último segundo hacia la End Zone?", options: ["Pick Six", "Screen Pass", "Hail Mary", "Trick Play"], correct: 2 },
  { question: "¿Qué posición de la línea ofensiva es la encargada de centrar el balón (hacer el snap) al Quarterback?", options: ["Guard", "Tackle", "Center", "Tight End"], correct: 2 },
  { question: "¿Cuántas yardas de castigo se otorgan generalmente por una falta de 'Sujetando' (Holding) de la ofensiva?", options: ["5 yardas", "10 yardas", "15 yardas", "20 yardas"], correct: 1 },
  { question: "¿Cómo se llama la jugada inicial con la que comienza cada mitad del partido o se reanuda tras una anotación?", options: ["Punt", "Snap", "Kickoff", "Safety"], correct: 2 },
  { question: "¿Qué sanción recibe la defensiva si un jugador cruza la línea de scrimmage antes de que el balón sea centrado?", options: ["Holding", "Offside (Fuera de lugar)", "Pass Interference", "Personal Foul"], correct: 1 },
  { question: "¿Cómo se denomina cuando la defensiva intercepta un pase y lo regresa hasta la zona de anotación rival para hacer un Touchdown?", options: ["Pick Six", "Touchback", "Safety", "Fumble Recovery"], correct: 0 },
  { question: "¿Cuál es el tiempo de posesión (reloj de jugada) que tiene la ofensiva para iniciar una jugada antes de ser penalizada por retraso de juego?", options: ["25 segundos", "30 segundos", "40 segundos", "45 segundos"], correct: 2 },
  { question: "¿Cuántos puntos otorga el punto extra pateado (PAT - Extra Point) justo después de anotar un Touchdown?", options: ["1 punto", "2 puntos", "3 puntos", "0 puntos"], correct: 0 },
  { question: "¿Cómo se llama el área del campo comprendida entre la línea de la yarda 20 y la zona de anotación (End Zone)?", options: ["No-Fly Zone", "Red Zone", "Comfort Zone", "Green Zone"], correct: 1 },
];

const TOTAL_QUESTIONS = 7;
const TIME_LIMIT = 12;
const MAX_POINTS_PER_QUESTION = 100;

let selectedQuestions = [];
let currentQuestionIndex = 0;
let score = 0;
let timerInterval;
let timeLeft = TIME_LIMIT;

function startQuiz() {
  selectedQuestions = [...questionBank].sort(() => Math.random() - 0.5).slice(0, TOTAL_QUESTIONS);
  currentQuestionIndex = 0;
  score = 0;

  showScreen('quiz-screen');
  showQuestion();
}

function showQuestion() {
  resetState();
  const q = selectedQuestions[currentQuestionIndex];
  
  document.getElementById('question-number').textContent = `Pregunta ${currentQuestionIndex + 1}/${TOTAL_QUESTIONS}`;
  document.getElementById('question-text').textContent = q.question;

  const buttons = document.querySelectorAll('.btn-option');
  buttons.forEach((btn, index) => {
    btn.textContent = q.options[index];
  });

  startTimer();
}

function resetState() {
  clearInterval(timerInterval);
  timeLeft = TIME_LIMIT;
  
  document.getElementById('timer').textContent = Math.ceil(timeLeft);

  const buttons = document.querySelectorAll('.btn-option');
  buttons.forEach((btn, index) => {
    btn.disabled = false;
    btn.className = `btn-option opt-${index}`;
  });
}

function startTimer() {
  timerInterval = setInterval(() => {
    timeLeft -= 0.1;
    
    if (timeLeft <= 0) {
      timeLeft = 0;
      document.getElementById('timer').textContent = 0;
      clearInterval(timerInterval);
      handleTimeOut();
    } else {
      document.getElementById('timer').textContent = Math.ceil(timeLeft);
    }
  }, 100);
}

function selectAnswer(selectedIndex) {
  clearInterval(timerInterval);
  const q = selectedQuestions[currentQuestionIndex];
  const buttons = document.querySelectorAll('.btn-option');

  buttons.forEach(btn => btn.disabled = true);

  if (selectedIndex === q.correct) {
    const pointsGained = Math.round((timeLeft / TIME_LIMIT) * MAX_POINTS_PER_QUESTION);
    score += pointsGained;
    buttons[selectedIndex].classList.add('correct');
  } else {
    buttons[selectedIndex].classList.add('incorrect');
    buttons[q.correct].classList.add('correct');
  }

  setTimeout(nextQuestion, 1500);
}

function handleTimeOut() {
  const q = selectedQuestions[currentQuestionIndex];
  const buttons = document.querySelectorAll('.btn-option');

  buttons.forEach(btn => btn.disabled = true);
  buttons[q.correct].classList.add('correct');

  setTimeout(nextQuestion, 1500);
}

function nextQuestion() {
  currentQuestionIndex++;
  if (currentQuestionIndex < TOTAL_QUESTIONS) {
    showQuestion();
  } else {
    showResults();
  }
}

async function showResults() {
  const maxPossibleScore = TOTAL_QUESTIONS * MAX_POINTS_PER_QUESTION;
  
  showScreen('result-screen');
  document.getElementById('score-text').textContent = `Obtuviste ${score} de ${maxPossibleScore} puntos posibles.`;

  localStorage.setItem('rw_completed', 'true');
  localStorage.setItem('rw_score', score.toString());
  
  if (currentUser && typeof supabaseClient !== 'undefined') {
    try {
      const { data, error } = await supabaseClient
        .from('scores')
        .insert([
          {
            name: currentUser.name,
            email: currentUser.email,
            social: currentUser.social,
            score: score
          }
        ]);

      if (error) console.error('Error de Supabase:', error.message);
    } catch (err) {
      console.error('Error de conexión:', err);
    }
  }
}

// =========================================================
// GRÁFICAS DE RADAR (CHART.JS)
// =========================================================
function initRadarCharts() {
  const commonRadarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        angleLines: { color: 'rgba(255, 255, 255, 0.15)' },
        grid: { color: 'rgba(255, 255, 255, 0.15)' },
        pointLabels: { 
          color: '#e0e0e0', 
          font: { size: 10, weight: 'bold' } 
        },
        suggestedMin: 0,
        suggestedMax: 100,
        ticks: { display: false }
      }
    },
    plugins: {
      legend: { 
        labels: { color: '#ffffff', font: { size: 11 } }, 
        position: 'bottom' 
      }
    }
  };

  // 1. Gráfica Quarterbacks
  new Chart(document.getElementById('qbChart').getContext('2d'), {
    type: 'radar',
    data: {
      labels: ['% Efectividad', 'Yardas Pase', 'Yardas Acarreo', 'Touchdowns (Pase)', 'Primeros Downs'],
      datasets: [
        {
          label: 'Fernando Escalona (#14)',
          data: [54, 100, 68.4, 100, 87.5],
          backgroundColor: 'rgba(54, 162, 235, 0.4)',
          borderColor: 'rgba(54, 162, 235, 1)',
          pointBackgroundColor: 'rgba(54, 162, 235, 1)'
        },
        {
          label: 'Iker Muñoz (#9)',
          data: [38, 100, 100, 50, 100],
          backgroundColor: 'rgba(227, 24, 55, 0.4)',
          borderColor: 'rgba(227, 24, 55, 1)',
          pointBackgroundColor: 'rgba(227, 24, 55, 1)'
        }
      ]
    },
    options: commonRadarOptions
  });

  // 2. Gráfica Corredores
  new Chart(document.getElementById('rbChart').getContext('2d'), {
    type: 'radar',
    data: {
      labels: ['Acarreos', 'Yardas', 'Promedio yd/acarreo', 'Touchdowns'],
      datasets: [
        {
          label: 'Moisés Díaz (#20)',
          data: [100, 100, 92.6, 100],
          backgroundColor: 'rgba(40, 167, 69, 0.4)',
          borderColor: 'rgba(40, 167, 69, 1)',
          pointBackgroundColor: 'rgba(40, 167, 69, 1)'
        },
        {
          label: 'Emiliano Hernández (#32)',
          data: [50, 54, 100, 0],
          backgroundColor: 'rgba(255, 193, 7, 0.4)',
          borderColor: 'rgba(255, 193, 7, 1)',
          pointBackgroundColor: 'rgba(255, 193, 7, 1)'
        }
      ]
    },
    options: commonRadarOptions
  });

  // 3. Gráfica Receptores
  new Chart(document.getElementById('wrChart').getContext('2d'), {
    type: 'radar',
    data: {
      labels: ['Recepciones', 'Yardas Recibidas', 'Promedio yd/rec', 'Touchdowns'],
      datasets: [
        {
          label: 'Genaro Flores (#0)',
          data: [81.8, 75.4, 35.9, 0],
          backgroundColor: 'rgba(153, 102, 255, 0.4)',
          borderColor: 'rgba(153, 102, 255, 1)',
          pointBackgroundColor: 'rgba(153, 102, 255, 1)'
        },
        {
          label: 'André Vergara (#18)',
          data: [100, 100, 53.0, 0],
          backgroundColor: 'rgba(255, 159, 64, 0.4)',
          borderColor: 'rgba(255, 159, 64, 1)',
          pointBackgroundColor: 'rgba(255, 159, 64, 1)'
        },
        {
          label: 'Sigfrido López (#6)',
          data: [90.9, 85.7, 49.8, 100],
          backgroundColor: 'rgba(75, 192, 192, 0.4)',
          borderColor: 'rgba(75, 192, 192, 1)',
          pointBackgroundColor: 'rgba(75, 192, 192, 1)'
        },
        {
          label: 'Santiago Vargas (#19)',
          data: [0, 0, 100, 0],
          backgroundColor: 'rgba(201, 203, 207, 0.4)',
          borderColor: 'rgba(201, 203, 207, 1)',
          pointBackgroundColor: 'rgba(201, 203, 207, 1)'
        }
      ]
    },
    options: commonRadarOptions
  });

  // 4. Gráfica Defensiva
  new Chart(document.getElementById('defChart').getContext('2d'), {
    type: 'radar',
    data: {
      labels: ['Tackleadas', 'Capturas', 'Intercepciones', 'Fumbles Rec.'],
      datasets: [
        {
          label: 'Emilio Salvador (#28)',
          data: [100, 0, 100, 0],
          backgroundColor: 'rgba(255, 99, 132, 0.4)',
          borderColor: 'rgba(255, 99, 132, 1)',
          pointBackgroundColor: 'rgba(255, 99, 132, 1)'
        },
        {
          label: 'Santiago Cerezo (#34)',
          data: [75, 0, 66.7, 100],
          backgroundColor: 'rgba(54, 162, 235, 0.4)',
          borderColor: 'rgba(54, 162, 235, 1)',
          pointBackgroundColor: 'rgba(54, 162, 235, 1)'
        },
        {
          label: 'Elian García (#17)',
          data: [85, 100, 0, 0],
          backgroundColor: 'rgba(255, 206, 86, 0.4)',
          borderColor: 'rgba(255, 206, 86, 1)',
          pointBackgroundColor: 'rgba(255, 206, 86, 1)'
        },
        {
          label: 'Gael Amador (#21)',
          data: [80, 100, 33.3, 100],
          backgroundColor: 'rgba(75, 192, 192, 0.4)',
          borderColor: 'rgba(75, 192, 192, 1)',
          pointBackgroundColor: 'rgba(75, 192, 192, 1)'
        }
      ]
    },
    options: commonRadarOptions
  });
}

// =========================================================
// LÓGICA DEL MODAL DE VALORACIÓN
// =========================================================
let currentRating = 0;

function openFeedbackModal() {
  document.getElementById('feedback-modal').classList.remove('hidden');
}

function closeFeedbackModal() {
  document.getElementById('feedback-modal').classList.add('hidden');
  resetFeedbackForm();
}

function setRating(rating) {
  currentRating = rating;
  const stars = document.querySelectorAll('.rating-stars span');
  stars.forEach((star, index) => {
    if (index < rating) {
      star.classList.add('active');
    } else {
      star.classList.remove('active');
    }
  });
}

function resetFeedbackForm() {
  currentRating = 0;
  const commentInput = document.getElementById('feedback-comment');
  if (commentInput) commentInput.value = '';
  const stars = document.querySelectorAll('.rating-stars span');
  stars.forEach(star => star.classList.remove('active'));
}

async function submitFeedback() {
  const commentInput = document.getElementById('feedback-comment');
  const comment = commentInput ? commentInput.value.trim() : '';

  if (currentRating === 0) {
    alert('Por favor selecciona al menos una estrella para valorar.');
    return;
  }

  if (typeof supabaseClient !== 'undefined') {
    try {
      const { data, error } = await supabaseClient.from('feedback').insert([
        {
          rating: currentRating,
          comment: comment,
          user_name: currentUser ? currentUser.name : 'Anónimo',
          user_email: currentUser ? currentUser.email : null
        }
      ]);

      if (error) throw error;

      alert('¡Muchas gracias por tus comentarios!');
      closeFeedbackModal();
    } catch (error) {
      console.error('Error al guardar la valoración:', error.message);
      alert('Hubo un error al guardar tu opinión. Inténtalo de nuevo.');
    }
  } else {
    alert('¡Muchas gracias por tus comentarios!');
    closeFeedbackModal();
  }
}