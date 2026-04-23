// ============================================================
// Music theory data
// ============================================================
const CHROMATIC_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const CHROMATIC_FLAT  = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const ALL_NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Standard tuning, string 1 (high E) to string 6 (low E)
const STRING_OPEN_NOTES = ['E', 'B', 'G', 'D', 'A', 'E'];

function noteAt(stringIdx, fret) {
    // stringIdx: 1..6 (1 = high E)
    const openNote = STRING_OPEN_NOTES[stringIdx - 1];
    const openIdx = CHROMATIC_SHARP.indexOf(openNote);
    return CHROMATIC_SHARP[(openIdx + fret) % 12];
}

function normalizeNote(note) {
    // Map flats to sharp equivalent for internal comparison
    const flatToSharp = { 'Db': 'C#', 'Eb': 'D#', 'Gb': 'F#', 'Ab': 'G#', 'Bb': 'A#' };
    return flatToSharp[note] || note;
}

// ============================================================
// Chord database - positions from string 6 (low E) to string 1 (high E)
// Value: fret number or 'x' for muted
// ============================================================
const CHORDS = {
    // Majors naturals
    'C':   { positions: ['x', 3, 2, 0, 1, 0] },
    'D':   { positions: ['x', 'x', 0, 2, 3, 2] },
    'E':   { positions: [0, 2, 2, 1, 0, 0] },
    'F':   { positions: [1, 3, 3, 2, 1, 1] },
    'G':   { positions: [3, 2, 0, 0, 0, 3] },
    'A':   { positions: ['x', 0, 2, 2, 2, 0] },
    'B':   { positions: ['x', 2, 4, 4, 4, 2] },
    // Minors naturals
    'Cm':  { positions: ['x', 3, 5, 5, 4, 3] },
    'Dm':  { positions: ['x', 'x', 0, 2, 3, 1] },
    'Em':  { positions: [0, 2, 2, 0, 0, 0] },
    'Fm':  { positions: [1, 3, 3, 1, 1, 1] },
    'Gm':  { positions: [3, 5, 5, 3, 3, 3] },
    'Am':  { positions: ['x', 0, 2, 2, 1, 0] },
    'Bm':  { positions: ['x', 2, 4, 4, 3, 2] },
    // Majors sharps
    'C#':  { positions: ['x', 4, 6, 6, 6, 4] },
    'D#':  { positions: ['x', 6, 8, 8, 8, 6] },
    'F#':  { positions: [2, 4, 4, 3, 2, 2] },
    'G#':  { positions: [4, 6, 6, 5, 4, 4] },
    'A#':  { positions: ['x', 1, 3, 3, 3, 1] },
    // Minors sharps
    'C#m': { positions: ['x', 4, 6, 6, 5, 4] },
    'D#m': { positions: ['x', 6, 8, 8, 7, 6] },
    'F#m': { positions: [2, 4, 4, 2, 2, 2] },
    'G#m': { positions: [4, 6, 6, 4, 4, 4] },
    'A#m': { positions: ['x', 1, 3, 3, 2, 1] },
    // Flats = aliases for sharps
    'Db':  { positions: ['x', 4, 6, 6, 6, 4], alias: 'C#' },
    'Eb':  { positions: ['x', 6, 8, 8, 8, 6], alias: 'D#' },
    'Gb':  { positions: [2, 4, 4, 3, 2, 2], alias: 'F#' },
    'Ab':  { positions: [4, 6, 6, 5, 4, 4], alias: 'G#' },
    'Bb':  { positions: ['x', 1, 3, 3, 3, 1], alias: 'A#' },
    'Dbm': { positions: ['x', 4, 6, 6, 5, 4], alias: 'C#m' },
    'Ebm': { positions: ['x', 6, 8, 8, 7, 6], alias: 'D#m' },
    'Gbm': { positions: [2, 4, 4, 2, 2, 2], alias: 'F#m' },
    'Abm': { positions: [4, 6, 6, 4, 4, 4], alias: 'G#m' },
    'Bbm': { positions: ['x', 1, 3, 3, 2, 1], alias: 'A#m' },
};

// ============================================================
// Router
// ============================================================
function navigate(pageId) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    const target = document.getElementById(pageId);
    if (target) target.classList.add('active');
    if (pageId === 'page-history') renderHistory();
}

document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-target]');
    if (target) navigate(target.dataset.target);
});

// ============================================================
// Settings bindings
// ============================================================
function bindChipGroup(container, options = {}) {
    const multi = container.classList.contains('multi');
    container.addEventListener('click', (e) => {
        const chip = e.target.closest('.chip');
        if (!chip) return;
        if (multi) {
            chip.classList.toggle('active');
            const hasActive = container.querySelectorAll('.chip.active').length > 0;
            if (!hasActive) chip.classList.add('active'); // keep at least one
        } else {
            container.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
        }
    });
}

document.querySelectorAll('.chip-group').forEach(g => bindChipGroup(g));

function getSingleChipValue(container) {
    const active = container.querySelector('.chip.active');
    return active ? active.dataset.value : null;
}

function getMultiChipValues(container) {
    return Array.from(container.querySelectorAll('.chip.active')).map(c => c.dataset.value);
}

// Notes settings sliders - keep start <= end
function bindRangePair(startId, endId) {
    const start = document.getElementById(startId);
    const end = document.getElementById(endId);
    const startVal = document.getElementById(startId + '-value');
    const endVal = document.getElementById(endId + '-value');
    const update = () => {
        if (parseInt(start.value) > parseInt(end.value)) {
            end.value = start.value;
        }
        startVal.textContent = start.value;
        endVal.textContent = end.value;
    };
    start.addEventListener('input', update);
    end.addEventListener('input', () => {
        if (parseInt(end.value) < parseInt(start.value)) {
            start.value = end.value;
        }
        startVal.textContent = start.value;
        endVal.textContent = end.value;
    });
    update();
}

bindRangePair('notes-fret-start', 'notes-fret-end');
bindRangePair('notes-string-start', 'notes-string-end');

// ============================================================
// Fretboard renderer
// ============================================================
function renderFretboard({ fretStart = 0, fretEnd = 12, markers = [], highlightCell = null, container = null }) {
    container = container || document.getElementById('fretboard-container');
    container.innerHTML = '';

    const fretCount = fretEnd - fretStart + 1;
    const showOpen = fretStart === 0;
    const fretboard = document.createElement('div');
    fretboard.className = 'fretboard';

    // Grid: string label | [open?] | frets
    const colCount = fretCount + 1; // +1 for string label
    const gridCols = `40px ${showOpen ? '40px ' : ''}repeat(${fretCount - (showOpen ? 1 : 0)}, 1fr)`;
    fretboard.style.gridTemplateColumns = 'auto';

    // Fret labels row
    const labelsRow = document.createElement('div');
    labelsRow.className = 'fret-labels';
    labelsRow.style.display = 'grid';
    labelsRow.style.gridTemplateColumns = gridCols;
    const emptyLbl = document.createElement('div');
    labelsRow.appendChild(emptyLbl);
    for (let f = fretStart; f <= fretEnd; f++) {
        const lbl = document.createElement('div');
        lbl.className = 'fret-label';
        lbl.textContent = f;
        labelsRow.appendChild(lbl);
    }
    fretboard.appendChild(labelsRow);

    // Strings: render string 1 (high E) at top, string 6 (low E) at bottom
    for (let s = 1; s <= 6; s++) {
        const row = document.createElement('div');
        row.className = 'string-row';
        row.style.gridTemplateColumns = gridCols;
        if (s >= 5) row.classList.add('thickest');
        else if (s >= 3) row.classList.add('thick');

        const label = document.createElement('div');
        label.className = 'string-label';
        label.textContent = STRING_OPEN_NOTES[s - 1];
        row.appendChild(label);

        for (let f = fretStart; f <= fretEnd; f++) {
            const cell = document.createElement('div');
            cell.className = 'fret-cell';
            if (f === 0) cell.classList.add('open');

            // Inlay dots (frets 3, 5, 7, 9, 12, 15, 17, 19, 21) on string 4 (middle)
            if (s === 4 && [3, 5, 7, 9, 15, 17, 19, 21].includes(f)) {
                const inlay = document.createElement('div');
                inlay.className = 'fret-inlay';
                cell.appendChild(inlay);
            }
            if (f === 12 && (s === 3 || s === 5)) {
                const inlay = document.createElement('div');
                inlay.className = 'fret-inlay';
                cell.appendChild(inlay);
            }

            // Marker placement (for chord or note display)
            const marker = markers.find(m => m.string === s && m.fret === f);
            if (marker) {
                const m = document.createElement('div');
                m.className = 'fret-marker';
                if (marker.muted) m.classList.add('muted');
                if (marker.open) m.classList.add('open');
                if (marker.className) m.className += ' ' + marker.className;
                if (marker.label) m.textContent = marker.label;
                cell.appendChild(m);
            }

            if (highlightCell && highlightCell.string === s && highlightCell.fret === f) {
                const m = document.createElement('div');
                m.className = 'fret-marker';
                m.textContent = '?';
                cell.appendChild(m);
            }

            row.appendChild(cell);
        }
        fretboard.appendChild(row);
    }

    container.appendChild(fretboard);
}

// ============================================================
// Game state
// ============================================================
let gameState = null;

function startGame(config) {
    gameState = {
        ...config,
        score: 0,
        attempts: 0,
        startTime: Date.now(),
        endTime: Date.now() + config.duration * 1000,
        current: null,
        locked: false,
    };
    navigate('page-game');
    document.getElementById('feedback').textContent = '';
    updateStats();
    nextRound();
    gameState.timer = setInterval(tick, 250);
}

function tick() {
    if (!gameState) return;
    const remaining = Math.max(0, gameState.endTime - Date.now());
    const secs = Math.ceil(remaining / 1000);
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    document.getElementById('game-time').textContent = `${m}:${s.toString().padStart(2, '0')}`;
    if (remaining <= 0) endGame();
}

function updateStats() {
    document.getElementById('game-score').textContent = gameState.score;
    document.getElementById('game-attempts').textContent = gameState.attempts;
}

function nextRound() {
    if (gameState.mode === 'notes') nextNotesRound();
    else nextChordsRound();
}

// ============================================================
// Notes Game
// ============================================================
function nextNotesRound() {
    const { fretStart, fretEnd, stringStart, stringEnd } = gameState;
    const fret = randInt(fretStart, fretEnd);
    const string = randInt(stringStart, stringEnd);
    const note = noteAt(string, fret);

    gameState.current = { string, fret, answer: note };

    renderFretboard({
        fretStart,
        fretEnd,
        highlightCell: { string, fret },
    });

    document.getElementById('game-prompt').innerHTML =
        `Quelle est cette note ?<span class="hint">Corde ${string} &middot; Case ${fret}</span>`;

    renderAnswerButtons(ALL_NOTES, note, (chosen) => {
        handleAnswer(chosen === note, note);
    });
}

// ============================================================
// Chords Game
// ============================================================
function buildChordPool(roots, qualities, accidentals) {
    const pool = [];
    roots.forEach(root => {
        qualities.forEach(quality => {
            accidentals.forEach(acc => {
                let name;
                if (acc === 'natural') name = root;
                else if (acc === 'sharp') {
                    // B# / E# not used
                    if (root === 'B' || root === 'E') return;
                    name = root + '#';
                }
                else if (acc === 'flat') {
                    // F b / C b not used
                    if (root === 'C' || root === 'F') return;
                    name = root + 'b';
                }
                if (quality === 'min') name += 'm';
                if (CHORDS[name]) pool.push(name);
            });
        });
    });
    return [...new Set(pool)];
}

function nextChordsRound() {
    const pool = gameState.chordPool;
    const answer = pool[randInt(0, pool.length - 1)];
    const chord = CHORDS[answer];

    // Build markers from chord positions (array is string 6 to string 1)
    const markers = [];
    let maxFret = 0;
    let minFret = Infinity;
    chord.positions.forEach((pos, idx) => {
        const string = 6 - idx; // idx 0 = string 6, idx 5 = string 1
        if (pos === 'x') {
            markers.push({ string, fret: 0, muted: true, label: 'X' });
        } else if (pos === 0) {
            markers.push({ string, fret: 0, open: true, label: 'O' });
        } else {
            markers.push({ string, fret: pos });
            if (pos > maxFret) maxFret = pos;
            if (pos < minFret) minFret = pos;
        }
    });

    const fretStart = 0;
    const fretEnd = Math.max(5, maxFret + 1);

    gameState.current = { answer };

    renderFretboard({ fretStart, fretEnd, markers });

    document.getElementById('game-prompt').innerHTML =
        `Quel est cet accord ?<span class="hint">X = étouffée &middot; O = à vide</span>`;

    // Answer buttons stay in a stable order for the whole game (same pool, sorted)
    if (!gameState.stableChordChoices) {
        gameState.stableChordChoices = [...pool].sort();
    }
    const choices = gameState.stableChordChoices;

    renderAnswerButtons(choices, answer, (chosen) => {
        const chosenChord = CHORDS[chosen];
        const answerChord = CHORDS[answer];
        // Allow enharmonic equivalents (C# === Db, etc.)
        const correct = chosen === answer ||
            (chosenChord && answerChord &&
             (chosenChord.alias === answer || answerChord.alias === chosen ||
              (chosenChord.alias && answerChord.alias && chosenChord.alias === answerChord.alias)));
        handleAnswer(correct, answer);
    });
}

// ============================================================
// Shared game mechanics
// ============================================================
function renderAnswerButtons(options, correct, onPick) {
    const container = document.getElementById('answers');
    container.innerHTML = '';
    options.forEach(opt => {
        const btn = document.createElement('button');
        btn.className = 'answer-btn';
        btn.textContent = opt;
        btn.addEventListener('click', () => {
            if (gameState.locked) return;
            gameState.locked = true;
            onPick(opt);
            container.querySelectorAll('.answer-btn').forEach(b => {
                b.disabled = true;
                if (b.textContent === correct) b.classList.add('correct');
                else if (b === btn) b.classList.add('wrong');
            });
        });
        container.appendChild(btn);
    });
}

function handleAnswer(correct, answer) {
    gameState.attempts++;
    const feedback = document.getElementById('feedback');
    if (correct) {
        gameState.score++;
        feedback.textContent = 'Correct!';
        feedback.className = 'feedback correct';
    } else {
        feedback.textContent = `Réponse: ${answer}`;
        feedback.className = 'feedback wrong';
    }
    updateStats();
    setTimeout(() => {
        if (!gameState || Date.now() >= gameState.endTime) return;
        gameState.locked = false;
        feedback.textContent = '';
        feedback.className = 'feedback';
        nextRound();
    }, correct ? 650 : 1400);
}

function endGame() {
    if (!gameState) return;
    clearInterval(gameState.timer);
    const finalState = gameState;
    gameState = null;

    // Save to history
    saveHistoryEntry({
        mode: finalState.mode,
        score: finalState.score,
        attempts: finalState.attempts,
        duration: finalState.duration,
        config: finalState.configSummary,
        timestamp: Date.now(),
    });

    // End screen
    document.getElementById('end-score').textContent = finalState.score;
    const accuracy = finalState.attempts > 0
        ? Math.round((finalState.score / finalState.attempts) * 100)
        : 0;
    document.getElementById('end-details').innerHTML = `
        <div><strong>${finalState.attempts}</strong>Tentatives</div>
        <div><strong>${accuracy}%</strong>Précision</div>
        <div><strong>${formatDuration(finalState.duration)}</strong>Durée</div>
    `;
    window._lastGameConfig = finalState;
    navigate('page-end');
}

document.getElementById('quit-game').addEventListener('click', () => {
    if (gameState) {
        clearInterval(gameState.timer);
        gameState = null;
    }
    navigate('page-menu');
});

document.getElementById('play-again').addEventListener('click', () => {
    const last = window._lastGameConfig;
    if (!last) { navigate('page-menu'); return; }
    startGame({
        mode: last.mode,
        duration: last.duration,
        configSummary: last.configSummary,
        fretStart: last.fretStart,
        fretEnd: last.fretEnd,
        stringStart: last.stringStart,
        stringEnd: last.stringEnd,
        chordPool: last.chordPool,
    });
});

// ============================================================
// Start game buttons
// ============================================================
document.getElementById('start-notes-game').addEventListener('click', () => {
    const durationChips = document.querySelector('#page-notes-settings [data-setting="duration"]');
    const duration = parseInt(getSingleChipValue(durationChips));
    const fretStart = parseInt(document.getElementById('notes-fret-start').value);
    const fretEnd = parseInt(document.getElementById('notes-fret-end').value);
    const stringStart = parseInt(document.getElementById('notes-string-start').value);
    const stringEnd = parseInt(document.getElementById('notes-string-end').value);

    saveSettings({ notes: { duration, fretStart, fretEnd, stringStart, stringEnd } });

    startGame({
        mode: 'notes',
        duration,
        fretStart,
        fretEnd,
        stringStart,
        stringEnd,
        configSummary: `Cases ${fretStart}-${fretEnd} · Cordes ${stringStart}-${stringEnd}`,
    });
});

document.getElementById('start-chords-game').addEventListener('click', () => {
    const durationChips = document.querySelector('#page-chords-settings [data-setting="duration"]');
    const duration = parseInt(getSingleChipValue(durationChips));
    const roots = getMultiChipValues(document.getElementById('chord-roots'));
    const qualities = getMultiChipValues(document.getElementById('chord-qualities'));
    const accidentals = getMultiChipValues(document.getElementById('chord-accidentals'));

    const pool = buildChordPool(roots, qualities, accidentals);
    if (pool.length === 0) {
        alert('Aucun accord disponible avec ces paramètres');
        return;
    }

    saveSettings({ chords: { duration, roots, qualities, accidentals } });

    startGame({
        mode: 'chords',
        duration,
        chordPool: pool,
        configSummary: `${pool.length} accords · ${qualities.join('+')} · ${accidentals.join('+')}`,
    });
});

// ============================================================
// History (localStorage)
// ============================================================
const HISTORY_KEY = 'guitarLearning.history';
const SETTINGS_KEY = 'guitarLearning.settings';

function loadSettings() {
    try {
        return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
    } catch {
        return {};
    }
}

function saveSettings(patch) {
    const current = loadSettings();
    const merged = { ...current, ...patch };
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
}

function applySavedSettings() {
    const s = loadSettings();

    // Notes settings
    if (s.notes) {
        const n = s.notes;
        if (n.duration) {
            const group = document.querySelector('#page-notes-settings [data-setting="duration"]');
            group.querySelectorAll('.chip').forEach(c => {
                c.classList.toggle('active', c.dataset.value === String(n.duration));
            });
        }
        if (typeof n.fretStart === 'number') {
            document.getElementById('notes-fret-start').value = n.fretStart;
            document.getElementById('notes-fret-start-value').textContent = n.fretStart;
        }
        if (typeof n.fretEnd === 'number') {
            document.getElementById('notes-fret-end').value = n.fretEnd;
            document.getElementById('notes-fret-end-value').textContent = n.fretEnd;
        }
        if (typeof n.stringStart === 'number') {
            document.getElementById('notes-string-start').value = n.stringStart;
            document.getElementById('notes-string-start-value').textContent = n.stringStart;
        }
        if (typeof n.stringEnd === 'number') {
            document.getElementById('notes-string-end').value = n.stringEnd;
            document.getElementById('notes-string-end-value').textContent = n.stringEnd;
        }
    }

    // Chords settings
    if (s.chords) {
        const c = s.chords;
        if (c.duration) {
            const group = document.querySelector('#page-chords-settings [data-setting="duration"]');
            group.querySelectorAll('.chip').forEach(chip => {
                chip.classList.toggle('active', chip.dataset.value === String(c.duration));
            });
        }
        const applyMulti = (containerId, values) => {
            if (!values) return;
            document.getElementById(containerId).querySelectorAll('.chip').forEach(chip => {
                chip.classList.toggle('active', values.includes(chip.dataset.value));
            });
        };
        applyMulti('chord-roots', c.roots);
        applyMulti('chord-qualities', c.qualities);
        applyMulti('chord-accidentals', c.accidentals);
    }
}

function loadHistory() {
    try {
        return JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    } catch {
        return [];
    }
}

function saveHistoryEntry(entry) {
    const history = loadHistory();
    history.unshift(entry);
    if (history.length > 100) history.length = 100;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

function renderHistory() {
    const container = document.getElementById('history-list');
    const history = loadHistory();
    if (history.length === 0) {
        container.innerHTML = '<div class="history-empty">Aucune partie enregistrée</div>';
        return;
    }
    container.innerHTML = '';
    history.forEach(entry => {
        const div = document.createElement('div');
        div.className = 'history-entry';
        const modeLetter = entry.mode === 'notes' ? 'N' : 'A';
        const modeLabel = entry.mode === 'notes' ? 'Notes' : 'Accords';
        const date = new Date(entry.timestamp);
        const dateStr = date.toLocaleDateString('fr-FR', {
            day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit'
        });
        const accuracy = entry.attempts > 0 ? Math.round((entry.score / entry.attempts) * 100) : 0;
        div.innerHTML = `
            <div class="history-mode">${modeLetter}</div>
            <div class="history-body">
                <div class="history-title">${modeLabel} · ${formatDuration(entry.duration)}</div>
                <div class="history-meta">${dateStr} · ${entry.attempts} tentatives · ${accuracy}% &middot; ${entry.config || ''}</div>
            </div>
            <div class="history-score">${entry.score}</div>
        `;
        container.appendChild(div);
    });
}

document.getElementById('clear-history').addEventListener('click', () => {
    if (confirm('Effacer tout l\'historique ?')) {
        localStorage.removeItem(HISTORY_KEY);
        renderHistory();
    }
});

// ============================================================
// Learn mode
// ============================================================
document.querySelectorAll('[data-learn-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('[data-learn-tab]').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        document.querySelectorAll('.learn-panel').forEach(p => p.classList.remove('active'));
        document.getElementById(`learn-${btn.dataset.learnTab}-panel`).classList.add('active');
        if (btn.dataset.learnTab === 'notes') renderLearnNotes();
        else renderLearnChord();
    });
});

document.addEventListener('click', (e) => {
    const target = e.target.closest('[data-target]');
    if (target && target.dataset.target === 'page-learn') {
        setTimeout(() => {
            renderLearnNotes();
            buildLearnChordPicker();
        }, 0);
    }
});

let learnNoteFilter = 'all';
document.getElementById('learn-note-filter').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    learnNoteFilter = chip.dataset.value;
    const labels = { all: 'Toutes les notes', naturals: 'Notes naturelles' };
    document.getElementById('learn-filter-label').textContent = labels[learnNoteFilter] || `Note ${learnNoteFilter}`;
    renderLearnNotes();
});

function renderLearnNotes() {
    const container = document.getElementById('learn-fretboard');
    container.innerHTML = '';
    const fretStart = 0, fretEnd = 12;
    const markers = [];
    for (let s = 1; s <= 6; s++) {
        for (let f = fretStart; f <= fretEnd; f++) {
            const note = noteAt(s, f);
            let show = false;
            if (learnNoteFilter === 'all') show = true;
            else if (learnNoteFilter === 'naturals') show = !note.includes('#');
            else show = note === learnNoteFilter;
            if (show) {
                const isNatural = !note.includes('#');
                markers.push({
                    string: s, fret: f, label: note,
                    className: isNatural ? 'note-label natural' : 'note-label accidental'
                });
            }
        }
    }
    renderFretboard({ fretStart, fretEnd, markers, container });
}

function buildLearnChordPicker() {
    const picker = document.getElementById('learn-chord-picker');
    if (picker.children.length > 0) return;
    const chordNames = Object.keys(CHORDS).filter(n => !CHORDS[n].alias);
    // Sort: root order, majors before minors
    const rootOrder = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    chordNames.sort((a, b) => {
        const aMin = a.endsWith('m') ? 1 : 0;
        const bMin = b.endsWith('m') ? 1 : 0;
        if (aMin !== bMin) return aMin - bMin;
        const aRoot = a.replace('m', '');
        const bRoot = b.replace('m', '');
        return rootOrder.indexOf(aRoot) - rootOrder.indexOf(bRoot);
    });
    chordNames.forEach((name, i) => {
        const btn = document.createElement('button');
        btn.className = 'chip' + (i === 0 ? ' active' : '');
        btn.dataset.value = name;
        btn.textContent = name;
        btn.addEventListener('click', () => {
            picker.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
            btn.classList.add('active');
            renderLearnChord();
        });
        picker.appendChild(btn);
    });
    renderLearnChord();
}

function renderLearnChord() {
    const picker = document.getElementById('learn-chord-picker');
    const active = picker.querySelector('.chip.active');
    if (!active) return;
    const name = active.dataset.value;
    const chord = CHORDS[name];
    const container = document.getElementById('learn-chord-fretboard');
    container.innerHTML = '';

    const markers = [];
    let maxFret = 0;
    chord.positions.forEach((pos, idx) => {
        const string = 6 - idx;
        if (pos === 'x') markers.push({ string, fret: 0, muted: true, label: 'X' });
        else if (pos === 0) markers.push({ string, fret: 0, open: true, label: 'O' });
        else {
            markers.push({ string, fret: pos, label: noteAt(string, pos) });
            if (pos > maxFret) maxFret = pos;
        }
    });
    const fretEnd = Math.max(5, maxFret + 1);
    renderFretboard({ fretStart: 0, fretEnd, markers, container });

    const notes = chord.positions
        .map((pos, idx) => (typeof pos === 'number') ? noteAt(6 - idx, pos) : null)
        .filter(Boolean);
    document.getElementById('learn-chord-caption').textContent =
        `Notes: ${[...new Set(notes)].join(' - ')}`;
}

// ============================================================
// Utilities
// ============================================================
function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function formatDuration(secs) {
    const m = Math.floor(secs / 60);
    return `${m} min`;
}

applySavedSettings();
