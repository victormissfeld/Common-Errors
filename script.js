/**
 * ERROR HUNT – KNN English Game
 * script.js – Game logic
 */

// ── State ────────────────────────────────────────────────────
const state = {
  deck:          [],       // shuffled sentences for current session
  usedSentences: [],       // sentences already shown
  current:       null,     // current sentence object
  phase:         'welcome',// welcome | playing | options | correct | end
  selectedTopics: [...ALL_TOPICS],
  showTranslation: false,
  projectionMode: false,
  hideSentence:   false,
  usedPanelOpen:  false,
  filterOpen:     false,
  wordFoundCorrect: false, // true once user tapped right word
};

// ── DOM refs ─────────────────────────────────────────────────
const $ = id => document.getElementById(id);

// ── Init ─────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildUI();
  render();
});

// ── Build static UI ──────────────────────────────────────────
function buildUI() {
  document.body.innerHTML = `
    <!-- HEADER -->
    <header class="header">
      <div class="header-brand">
        <div class="brand-name">KNN</div>
        <div class="brand-sub" data-en="IDIOMAS" data-pt="IDIOMAS">IDIOMAS</div>
      </div>
      <div class="header-title">
        <div class="game-name">ERROR HUNT</div>
        <div class="game-sub" data-en="English Game" data-pt="Jogo de Inglês">English Game</div>
      </div>
    </header>

    <!-- COUNTER -->
    <div class="counter-bar" id="counterBar"></div>

    <!-- MAIN CARD -->
    <div class="card" id="mainCard">
      <div id="cardContent"></div>
    </div>

    <!-- CONTROLS -->
    <div class="controls">
      <button class="btn-primary" id="btnMain" onclick="handleMain()">
        ▶ <span data-en="START" data-pt="COMEÇAR">START</span>
      </button>

      <div class="btn-row">
        <button class="btn-secondary" id="btnHide" onclick="toggleHide()">
          👁 <span data-en="HIDE" data-pt="OCULTAR">HIDE</span>
        </button>
        <button class="btn-secondary btn-translation" id="btnTranslation" onclick="toggleTranslation()">
          🇧🇷 <span data-en="TRANSLATION" data-pt="TRADUÇÃO">TRANSLATION</span>
        </button>
      </div>

      <div class="btn-row-3">
        <button class="btn-secondary danger" onclick="resetGame()">
          🔄 <span data-en="RESET" data-pt="RESETAR">RESET</span>
        </button>
        <button class="btn-secondary" id="btnProjection" onclick="toggleProjection()">
          📺 <span data-en="PROJECTION" data-pt="PROJEÇÃO">PROJECTION</span>
        </button>
        <button class="btn-secondary" onclick="openFilters()">
          🎛 <span data-en="FILTERS" data-pt="FILTROS">FILTERS</span>
        </button>
      </div>
    </div>

    <!-- USED PANEL -->
    <div class="used-panel">
      <button class="used-toggle" onclick="toggleUsedPanel()">
        📋 <span id="usedToggleLabel" data-en="USED SENTENCES ▸" data-pt="FRASES USADAS ▸">USED SENTENCES ▸</span>
      </button>
      <div class="used-list" id="usedList"></div>
    </div>

    <!-- FILTER OVERLAY -->
    <div class="filter-overlay hidden" id="filterOverlay" onclick="overlayClick(event)">
      <div class="filter-panel" id="filterPanel">
        <div class="filter-header">
          <div class="filter-title" data-en="Filter Topics" data-pt="Filtrar Tópicos">Filter Topics</div>
          <button class="filter-close" onclick="closeFilters()">✕</button>
        </div>
        <div class="filter-actions">
          <button class="filter-action-btn" onclick="selectAllTopics()" data-en="Select All" data-pt="Selecionar Tudo">Select All</button>
          <button class="filter-action-btn" onclick="clearAllTopics()" data-en="Clear All" data-pt="Limpar Tudo">Clear All</button>
        </div>
        <div class="filter-topics" id="filterTopics"></div>
        <button class="btn-primary filter-apply mt-1" onclick="applyFilters()">
          ✓ <span data-en="APPLY FILTERS" data-pt="APLICAR FILTROS">APPLY FILTERS</span>
        </button>
      </div>
    </div>
  `;

  buildFilterList();
}

// ── Render card content ───────────────────────────────────────
function render() {
  updateCounter();
  updateTranslationState();

  const content = $('cardContent');

  switch (state.phase) {

    case 'welcome':
      $('btnMain').querySelector('span').setAttribute('data-en','START');
      $('btnMain').querySelector('span').setAttribute('data-pt','COMEÇAR');
      $('btnMain').querySelector('span').textContent = state.showTranslation ? 'COMEÇAR' : 'START';
      $('btnMain').disabled = false;
      content.innerHTML = `
        <div class="welcome-icon">🔍</div>
        <div class="welcome-title" data-en="READY TO HUNT?" data-pt="PRONTO PARA CAÇAR?">${t('READY TO HUNT?','PRONTO PARA CAÇAR?')}</div>
        <div class="welcome-desc" data-en="Find the mistake in each sentence, choose the correction, and learn the grammar rule!" data-pt="Encontre o erro em cada frase, escolha a correção e aprenda a regra gramatical!">${t('Find the mistake in each sentence, choose the correction, and learn the grammar rule!','Encontre o erro em cada frase, escolha a correção e aprenda a regra gramatical!')}</div>
      `;
      break;

    case 'playing':
      renderPlayingPhase(content);
      break;

    case 'options':
      renderOptionsPhase(content);
      break;

    case 'correct':
      renderCorrectPhase(content);
      break;

    case 'end':
      renderEndPhase(content);
      break;
  }

  updateTranslationState(); // re-apply after re-render
}

// ── Playing phase ─────────────────────────────────────────────
function renderPlayingPhase(content) {
  const s = state.current;
  $('btnMain').disabled = true;
  $('btnMain').querySelector('span').textContent = t('NEXT SENTENCE ▶','PRÓXIMA FRASE ▶');

  content.innerHTML = `
    <div class="topic-badge">📌 ${TOPIC_LABELS[s.topic]}</div>
    <div class="instruction" data-en="👆 Tap the word with the error" data-pt="👆 Toque na palavra com o erro">
      ${t('👆 Tap the word with the error','👆 Toque na palavra com o erro')}
    </div>
    <div class="sentence-container" id="sentenceContainer"></div>
    <div id="playFeedback"></div>
  `;

  buildWords(s);
}

function buildWords(s) {
  const container = $('sentenceContainer');
  container.innerHTML = '';
  s.words.forEach((word, idx) => {
    const btn = document.createElement('button');
    btn.className = 'sentence-word' + (state.hideSentence ? ' hidden-word' : '');
    btn.textContent = word;
    btn.dataset.idx = idx;
    btn.onclick = () => handleWordClick(idx);
    container.appendChild(btn);
  });
}

function handleWordClick(idx) {
  if (state.wordFoundCorrect) return;
  const s = state.current;
  const words = document.querySelectorAll('.sentence-word');

  if (idx === s.wrongWordIndex) {
    // Correct word found!
    state.wordFoundCorrect = true;
    words.forEach(w => { w.classList.add('disabled'); w.style.pointerEvents='none'; });
    words[idx].classList.add('correct-word');

    // Small delay then show options
    setTimeout(() => {
      state.phase = 'options';
      render();
    }, 600);

  } else {
    // Wrong click – show X badge, shake
    const btn = words[idx];
    if (btn.classList.contains('wrong-click')) return; // already marked
    btn.classList.add('wrong-click');

    // Add X badge
    const xBadge = document.createElement('span');
    xBadge.className = 'x-badge';
    xBadge.textContent = '✕';
    btn.appendChild(xBadge);

    // Remove after 1.2s
    setTimeout(() => {
      btn.classList.remove('wrong-click');
      if (xBadge.parentNode === btn) btn.removeChild(xBadge);
    }, 1200);
  }
}

// ── Options phase ─────────────────────────────────────────────
function renderOptionsPhase(content) {
  const s = state.current;
  $('btnMain').disabled = true;
  $('btnMain').querySelector('span').textContent = t('NEXT SENTENCE ▶','PRÓXIMA FRASE ▶');

  const letters = ['A','B','C'];

  content.innerHTML = `
    <div class="topic-badge">📌 ${TOPIC_LABELS[s.topic]}</div>
    <div class="instruction" data-en="✅ Good! Now choose the correction:" data-pt="✅ Ótimo! Agora escolha a correção:">
      ${t('✅ Good! Now choose the correction:','✅ Ótimo! Agora escolha a correção:')}
    </div>
    <div class="sentence-container" id="sentenceContainer2"></div>
    <div class="options-label" data-en="Choose the right correction:" data-pt="Escolha a correção correta:">
      ${t('Choose the right correction:','Escolha a correção correta:')}
    </div>
    <div class="options-grid" id="optionsGrid"></div>
    <div id="optionFeedback"></div>
  `;

  // Re-render sentence with correct word highlighted
  const container = $('sentenceContainer2');
  s.words.forEach((word, idx) => {
    const span = document.createElement('span');
    span.className = 'sentence-word disabled' + (idx === s.wrongWordIndex ? ' correct-word' : '');
    span.textContent = word;
    container.appendChild(span);
  });

  // Options
  const grid = $('optionsGrid');
  s.options.forEach((opt, i) => {
    const btn = document.createElement('button');
    btn.className = 'correction-btn';
    btn.innerHTML = `<span class="option-letter">${letters[i]}</span> ${opt}`;
    btn.onclick = () => handleOptionClick(opt, btn, grid);
    grid.appendChild(btn);
  });
}

function handleOptionClick(opt, btn, grid) {
  const s = state.current;
  const allBtns = grid.querySelectorAll('.correction-btn');
  allBtns.forEach(b => b.disabled = true);

  if (opt === s.correctOption) {
    btn.classList.add('correct-answer');
    state.phase = 'correct';
    setTimeout(() => render(), 500);
  } else {
    btn.classList.add('wrong-answer');
    // Highlight correct
    allBtns.forEach(b => {
      if (b.textContent.trim().slice(1).trim() === s.correctOption || b.textContent.includes(s.correctOption)) {
        b.classList.add('correct-answer');
      }
    });
    setTimeout(() => {
      state.phase = 'correct';
      render();
    }, 1200);
  }
}

// ── Correct phase ─────────────────────────────────────────────
function renderCorrectPhase(content) {
  const s = state.current;
  $('btnMain').disabled = false;
  $('btnMain').querySelector('span').textContent = t('NEXT SENTENCE ▶','PRÓXIMA FRASE ▶');

  const expl = state.showTranslation ? s.explanationPT : s.explanationEN;
  const transl = state.showTranslation ? '' : `<div class="translation-text" data-translation="${s.sentenceTranslationPT}">🇧🇷 ${s.sentenceTranslationPT}</div>`;

  content.innerHTML = `
    <div class="topic-badge">📌 ${TOPIC_LABELS[s.topic]}</div>
    <div class="sentence-container" id="sentenceContainerDone"></div>
    <div class="explanation-box" id="explanationBox">
      <div class="expl-label">✅ ${t('Correct!','Correto!')}</div>
      <div class="expl-text" id="explText">${expl}</div>
      ${transl}
    </div>
  `;

  // Render corrected sentence
  const container = $('sentenceContainerDone');
  s.words.forEach((word, idx) => {
    const span = document.createElement('span');
    span.className = 'sentence-word disabled' + (idx === s.wrongWordIndex ? ' correct-word' : '');
    span.textContent = word;
    container.appendChild(span);
  });
}

// ── End phase ─────────────────────────────────────────────────
function renderEndPhase(content) {
  $('btnMain').disabled = false;
  $('btnMain').querySelector('span').textContent = t('PLAY AGAIN 🔄','JOGAR NOVAMENTE 🔄');
  content.innerHTML = `
    <div class="end-icon">🏆</div>
    <div class="end-title" data-en="ALL DONE!" data-pt="PARABÉNS!">${t('ALL DONE!','PARABÉNS!')}</div>
    <div class="end-sub" data-en="You've completed all available sentences. Press Play Again to restart." data-pt="Você completou todas as frases disponíveis. Pressione Jogar Novamente para recomeçar.">${t('You\'ve completed all available sentences. Press Play Again to restart.','Você completou todas as frases disponíveis. Pressione Jogar Novamente para recomeçar.')}</div>
  `;
}

// ── Main button handler ───────────────────────────────────────
function handleMain() {
  if (state.phase === 'welcome') {
    startGame();
  } else if (state.phase === 'correct') {
    nextSentence();
  } else if (state.phase === 'end') {
    resetGame();
  }
}

function startGame() {
  buildDeck();
  if (state.deck.length === 0) {
    alert(t('No topics selected. Please choose at least one topic in Filters.','Nenhum tópico selecionado. Escolha ao menos um tópico nos Filtros.'));
    return;
  }
  loadNextSentence();
}

function nextSentence() {
  if (state.deck.length === 0) {
    state.phase = 'end';
    render();
    return;
  }
  loadNextSentence();
}

function loadNextSentence() {
  state.current = state.deck.pop();
  state.usedSentences.unshift(state.current);
  state.wordFoundCorrect = false;
  state.hideSentence = false;
  updateHideBtn();
  state.phase = 'playing';
  render();
  updateUsedList();
}

function buildDeck() {
  const filtered = SENTENCE_BANK.filter(s => state.selectedTopics.includes(s.topic));
  // Remove already used
  const usedSentences = new Set(state.usedSentences.map(s => s.sentence));
  const fresh = filtered.filter(s => !usedSentences.has(s.sentence));

  // Shuffle
  const arr = fresh.length > 0 ? fresh : filtered; // if all used, restart pool
  state.deck = shuffle([...arr]);
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resetGame() {
  state.deck = [];
  state.usedSentences = [];
  state.current = null;
  state.phase = 'welcome';
  state.wordFoundCorrect = false;
  state.hideSentence = false;
  updateHideBtn();
  render();
  updateUsedList();
}

// ── Counter ───────────────────────────────────────────────────
function updateCounter() {
  const bar = $('counterBar');
  if (state.phase === 'welcome' || state.phase === 'end') {
    bar.textContent = '';
    return;
  }
  const total = state.deck.length + (state.current ? 1 : 0) + state.usedSentences.length;
  const remaining = state.deck.length + (state.current ? 1 : 0);
  bar.textContent = t(`${remaining} of ${total} sentences remaining`, `${remaining} de ${total} frases restantes`);
}

// ── Hide / Reveal ─────────────────────────────────────────────
function toggleHide() {
  if (state.phase !== 'playing' && state.phase !== 'options' && state.phase !== 'correct') return;
  state.hideSentence = !state.hideSentence;

  const card = $('mainCard');
  if (state.hideSentence) {
    card.classList.add('hidden-state');
    card.onclick = revealCard;
  } else {
    card.classList.remove('hidden-state');
    card.onclick = null;
  }
  updateHideBtn();

  // Toggle word visibility
  document.querySelectorAll('.sentence-word').forEach(w => {
    w.classList.toggle('hidden-word', state.hideSentence);
  });
}

function revealCard() {
  state.hideSentence = false;
  $('mainCard').classList.remove('hidden-state');
  $('mainCard').onclick = null;
  updateHideBtn();
  document.querySelectorAll('.sentence-word').forEach(w => w.classList.remove('hidden-word'));
}

function updateHideBtn() {
  const btn = $('btnHide');
  if (state.hideSentence) {
    btn.classList.add('active');
    btn.querySelector('span').setAttribute('data-en','REVEAL');
    btn.querySelector('span').setAttribute('data-pt','REVELAR');
    btn.querySelector('span').textContent = state.showTranslation ? 'REVELAR' : 'REVEAL';
  } else {
    btn.classList.remove('active');
    btn.querySelector('span').setAttribute('data-en','HIDE');
    btn.querySelector('span').setAttribute('data-pt','OCULTAR');
    btn.querySelector('span').textContent = state.showTranslation ? 'OCULTAR' : 'HIDE';
  }
}

// ── Translation toggle ────────────────────────────────────────
function toggleTranslation() {
  state.showTranslation = !state.showTranslation;
  $('btnTranslation').classList.toggle('active', state.showTranslation);
  document.body.classList.toggle('pt', state.showTranslation);
  updateTranslationState();
  render();
}

function updateTranslationState() {
  // Update all elements with data-en / data-pt
  document.querySelectorAll('[data-en]').forEach(el => {
    const key = state.showTranslation ? 'data-pt' : 'data-en';
    el.textContent = el.getAttribute(key) || el.getAttribute('data-en');
  });
}

// Translation helper
function t(en, pt) {
  return state.showTranslation ? pt : en;
}

// ── Projection mode ───────────────────────────────────────────
function toggleProjection() {
  state.projectionMode = !state.projectionMode;
  document.body.classList.toggle('projection-mode', state.projectionMode);
  $('btnProjection').classList.toggle('active', state.projectionMode);
}

// ── Used sentences panel ──────────────────────────────────────
function toggleUsedPanel() {
  state.usedPanelOpen = !state.usedPanelOpen;
  const list = $('usedList');
  list.classList.toggle('open', state.usedPanelOpen);

  const label = $('usedToggleLabel');
  const arrow = state.usedPanelOpen ? '▾' : '▸';
  label.setAttribute('data-en', `USED SENTENCES ${arrow}`);
  label.setAttribute('data-pt', `FRASES USADAS ${arrow}`);
  label.textContent = t(`USED SENTENCES ${arrow}`, `FRASES USADAS ${arrow}`);
}

function updateUsedList() {
  const list = $('usedList');
  if (state.usedSentences.length === 0) {
    list.innerHTML = `<div class="used-item" style="opacity:0.5">${t('No sentences used yet.','Nenhuma frase usada ainda.')}</div>`;
    return;
  }
  list.innerHTML = state.usedSentences.map(s => `
    <div class="used-item">
      <span class="used-topic-tag">${TOPIC_LABELS[s.topic]}</span>
      <span>${s.sentence}</span>
    </div>
  `).join('');
}

// ── Filters ───────────────────────────────────────────────────
function buildFilterList() {
  const container = $('filterTopics');
  container.innerHTML = '';

  // Count sentences per topic
  const counts = {};
  ALL_TOPICS.forEach(t => { counts[t] = SENTENCE_BANK.filter(s => s.topic === t).length; });

  ALL_TOPICS.forEach(topic => {
    const isSelected = state.selectedTopics.includes(topic);
    const item = document.createElement('label');
    item.className = 'filter-topic-item' + (isSelected ? ' selected' : '');
    item.dataset.topic = topic;
    item.innerHTML = `
      <input type="checkbox" ${isSelected ? 'checked' : ''} data-topic="${topic}">
      <div class="filter-checkmark">${isSelected ? '✓' : ''}</div>
      <span class="filter-topic-label">${TOPIC_LABELS[topic]}</span>
      <span class="filter-count">${counts[topic]} sentences</span>
    `;
    item.onclick = (e) => {
      e.preventDefault();
      item.classList.toggle('selected');
      const chk = item.querySelector('input');
      chk.checked = !chk.checked;
      item.querySelector('.filter-checkmark').textContent = chk.checked ? '✓' : '';
    };
    container.appendChild(item);
  });
}

function openFilters() {
  buildFilterList();
  $('filterOverlay').classList.remove('hidden');
}

function closeFilters() {
  $('filterOverlay').classList.add('hidden');
}

function overlayClick(e) {
  if (e.target === $('filterOverlay')) closeFilters();
}

function selectAllTopics() {
  document.querySelectorAll('.filter-topic-item').forEach(item => {
    item.classList.add('selected');
    const chk = item.querySelector('input');
    chk.checked = true;
    item.querySelector('.filter-checkmark').textContent = '✓';
  });
}

function clearAllTopics() {
  document.querySelectorAll('.filter-topic-item').forEach(item => {
    item.classList.remove('selected');
    const chk = item.querySelector('input');
    chk.checked = false;
    item.querySelector('.filter-checkmark').textContent = '';
  });
}

function applyFilters() {
  const selected = [];
  document.querySelectorAll('.filter-topic-item.selected').forEach(item => {
    selected.push(item.dataset.topic);
  });

  if (selected.length === 0) {
    alert(t('Please select at least one topic.','Selecione ao menos um tópico.'));
    return;
  }

  state.selectedTopics = selected;
  closeFilters();

  // Rebuild deck if playing
  if (state.phase !== 'welcome') {
    buildDeck();
    updateCounter();
  }
}
