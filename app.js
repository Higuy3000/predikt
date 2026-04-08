// ========== STATE ==========
let currentLesson = 0;
let currentStep = 0;
let quizScore = 0;
let quizTotal = 0;
let streak = 0;
let lessonXPEarned = 0;
let currentView = 'home';

const UNLOCK_THRESHOLD = 70;
const XP_CORRECT = 20;
const XP_STREAK_BONUS = 5;
const XP_LESSON_COMPLETE = 30;

const LEVELS = [
    { name: 'Beginner', icon: '\u{1F331}', xp: 0 },
    { name: 'Learner', icon: '\u{1F4D6}', xp: 100 },
    { name: 'Intermediate', icon: '\u{1F4C8}', xp: 300 },
    { name: 'Analyst', icon: '\u{1F9E0}', xp: 550 },
    { name: 'Expert', icon: '\u{2B50}', xp: 850 },
    { name: 'Market Maker', icon: '\u{1F451}', xp: 1200 },
];

function loadState() {
    return {
        completedLessons: JSON.parse(localStorage.getItem('pm_completed') || '{}'),
        xp: parseInt(localStorage.getItem('pm_xp') || '0'),
        theme: localStorage.getItem('pm_theme') || 'blue',
        mode: localStorage.getItem('pm_mode') || 'light',
        fontSize: localStorage.getItem('pm_fontsize') || 'medium',
    };
}

function saveState(key, value) {
    localStorage.setItem(key, typeof value === 'object' ? JSON.stringify(value) : value);
}

// ========== INIT ==========
function init() {
    // Migrate to new Polymarket-style defaults
    if (!localStorage.getItem('ec_ui_v2')) {
        localStorage.removeItem('pm_theme');
        localStorage.removeItem('pm_mode');
        localStorage.setItem('ec_ui_v2', '1');
    }
    const state = loadState();
    applyTheme(state.theme);
    applyMode(state.mode);
    applyFontSize(state.fontSize);
    initUser();
    initMarkets();
    updateNavBalance();
    updateLevelBadge(state);
    renderHome();
    initParticles();
}

// ========== VIEW SWITCHING ==========
function switchView(view) {
    currentView = view;
    const views = ['home-view', 'markets-view', 'detail-view', 'learn-view'];
    views.forEach(id => {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    });

    // Show nav bar (hide during lessons)
    const nav = document.getElementById('navBar');
    if (nav) nav.style.display = '';

    // Update nav tab highlights
    document.querySelectorAll('.nav-tab').forEach(t => {
        t.classList.toggle('active', t.dataset.view === view || (view === 'detail' && t.dataset.view === 'markets'));
    });

    switch (view) {
        case 'home':
            document.getElementById('home-view').style.display = '';
            renderHome();
            break;
        case 'markets':
            document.getElementById('markets-view').style.display = '';
            renderMarketsView();
            break;
        case 'detail':
            document.getElementById('detail-view').style.display = '';
            renderMarketDetail();
            break;
        case 'learn':
            document.getElementById('learn-view').style.display = '';
            renderLanding();
            break;
    }
    window.scrollTo(0, 0);
}

// ========== HOME PAGE ==========
function renderHome() {
    const root = document.getElementById('home-root');
    if (!root) return;

    const state = loadState();
    updateLevelBadge(state);
    updateNavBalance();

    root.innerHTML = `
        <div class="home-grid">
            ${renderLearnCard(state)}
            ${renderPortfolioSummary()}
            ${renderGroupCard()}
            ${renderGroupManagement()}
        </div>
    `;
}

function renderLearnCard(state) {
    const level = getCurrentLevel(state.xp);
    const nextLevel = getNextLevel(state.xp);
    const completed = Object.keys(state.completedLessons).length;
    const total = typeof lessons !== 'undefined' ? lessons.length : 5;
    const progress = nextLevel ? Math.min(((state.xp - level.xp) / (nextLevel.xp - level.xp)) * 100, 100) : 100;

    // Find next available lesson
    let nextLessonIdx = -1;
    if (typeof lessons !== 'undefined') {
        for (let i = 0; i < lessons.length; i++) {
            if (state.completedLessons[i] === undefined && isLessonUnlocked(i, state.completedLessons)) {
                nextLessonIdx = i;
                break;
            }
        }
    }

    return `
    <div class="home-section learn-section">
        <div class="section-header">
            <h3>Learn Trading</h3>
            <span class="section-badge">${level.icon} ${level.name}</span>
        </div>
        <div class="learn-progress">
            <div class="learn-stats">
                <span>${completed}/${total} lessons</span>
                <span>${state.xp} XP</span>
            </div>
            <div class="xp-bar small">
                <div class="xp-bar-fill" style="width:${progress}%"></div>
            </div>
        </div>
        ${nextLessonIdx >= 0 ? `<p class="section-desc">Next: ${lessons[nextLessonIdx].title}</p>` : completed >= total ? '<p class="section-desc">All lessons complete!</p>' : ''}
        <button class="btn-sm btn-primary" onclick="switchView('learn')">
            ${completed > 0 ? 'Continue Learning' : 'Start Learning'}
        </button>
    </div>`;
}

// ========== LANDING (full lesson path in learn view) ==========
function renderLanding() {
    const state = loadState();
    renderXPBar(state);
    renderLessonPath(state);
}

function renderXPBar(state) {
    const level = getCurrentLevel(state.xp);
    const nextLevel = getNextLevel(state.xp);
    const el = id => document.getElementById(id);

    if (el('xpLevelIcon')) el('xpLevelIcon').textContent = level.icon;
    if (el('xpLevelTitle')) el('xpLevelTitle').textContent = level.name;
    if (el('xpAmount')) el('xpAmount').textContent = `${state.xp} XP`;

    if (nextLevel) {
        if (el('xpNext')) el('xpNext').textContent = `Next: ${nextLevel.name} at ${nextLevel.xp} XP`;
        const progress = ((state.xp - level.xp) / (nextLevel.xp - level.xp)) * 100;
        if (el('xpBarFill')) el('xpBarFill').style.width = Math.min(progress, 100) + '%';
    } else {
        if (el('xpNext')) el('xpNext').textContent = 'Max level reached!';
        if (el('xpBarFill')) el('xpBarFill').style.width = '100%';
    }
}

function updateLevelBadge(state) {
    const level = getCurrentLevel(state.xp);
    const el = id => document.getElementById(id);
    if (el('levelIcon')) el('levelIcon').textContent = level.icon;
    if (el('levelName')) el('levelName').textContent = level.name;
}

function getCurrentLevel(xp) {
    for (let i = LEVELS.length - 1; i >= 0; i--) {
        if (xp >= LEVELS[i].xp) return LEVELS[i];
    }
    return LEVELS[0];
}

function getNextLevel(xp) {
    for (let i = 0; i < LEVELS.length; i++) {
        if (xp < LEVELS[i].xp) return LEVELS[i];
    }
    return null;
}

function isLessonUnlocked(index, completedLessons) {
    if (index === 0) return true;
    const prevScore = completedLessons[index - 1];
    return prevScore !== undefined && prevScore >= UNLOCK_THRESHOLD;
}

function renderLessonPath(state) {
    const container = document.getElementById('lessonPath');
    if (!container) return;
    let html = '';

    const lessonDescriptions = [
        'The basics of how prediction markets work',
        'Understanding what market prices really mean',
        'Buying, selling, and resolving contracts',
        'Liquidity, spreads, and order books',
        'Making smarter predictions',
    ];

    lessons.forEach((lesson, i) => {
        const unlocked = isLessonUnlocked(i, state.completedLessons);
        const completed = state.completedLessons[i] !== undefined;
        const score = state.completedLessons[i];
        const isAvailable = unlocked && !completed;

        let nodeClass = 'locked', nodeContent = `<span class="lock-icon">\u{1F512}</span>`;
        if (completed) { nodeClass = 'completed'; nodeContent = `<span class="check-icon">\u2713</span>`; }
        else if (unlocked) { nodeClass = 'available'; nodeContent = `${i + 1}`; }

        let badgeHtml = '';
        if (completed) badgeHtml = `<span class="card-badge score">${score}%</span>`;
        else if (unlocked) badgeHtml = `<span class="card-badge ready">Ready</span>`;
        else badgeHtml = `<span class="card-badge locked-badge">Locked</span>`;

        let cardClass = 'path-card';
        if (!unlocked) cardClass += ' locked';
        else if (isAvailable) cardClass += ' available';

        if (i > 0) {
            const connectorClass = state.completedLessons[i - 1] !== undefined ? 'completed' : '';
            html += `<div class="path-connector ${connectorClass}"></div>`;
        }

        html += `
            <div class="path-node">
                <div class="node-circle ${nodeClass}">${nodeContent}</div>
                <div class="${cardClass}" onclick="attemptStartLesson(${i})">
                    <div class="path-card-inner">
                        <div class="path-card-top">
                            <div><h3>${lesson.title}</h3><p>${lessonDescriptions[i] || getQuizCount(i) + ' questions'}</p></div>
                            ${badgeHtml}
                        </div>
                        ${completed ? `<div class="card-progress"><div class="card-progress-fill" style="width:${score}%"></div></div>` : ''}
                    </div>
                </div>
            </div>`;
    });
    container.innerHTML = html;
}

function getQuizCount(lessonIndex) {
    return lessons[lessonIndex].steps.filter(s => s.type === 'quiz').length;
}

// ========== LESSON LOGIC ==========
function attemptStartLesson(index) {
    const state = loadState();
    if (!isLessonUnlocked(index, state.completedLessons)) return;
    startLesson(index);
}

function startLesson(index) {
    currentLesson = index;
    currentStep = 0;
    quizScore = 0;
    quizTotal = 0;
    streak = 0;
    lessonXPEarned = 0;
    document.getElementById('navBar').style.display = 'none';
    showScreen('lesson');
    updateStreak();
    renderStep();
}

function showScreen(name) {
    document.querySelectorAll('#learn-view .screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(name);
    if (el) el.classList.add('active');
    window.scrollTo(0, 0);
}

function renderStep() {
    const lesson = lessons[currentLesson];
    const step = lesson.steps[currentStep];
    const total = lesson.steps.length;
    const progress = ((currentStep + 1) / (total + 1)) * 100;
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = `${currentStep + 1}/${total}`;
    document.getElementById('teachStep').style.display = 'none';
    document.getElementById('quizStep').style.display = 'none';
    document.getElementById('completeStep').style.display = 'none';
    if (step.type === 'teach') renderTeach(step);
    else if (step.type === 'quiz') renderQuiz(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTeach(step) {
    const container = document.getElementById('teachStep');
    container.style.display = 'block';
    container.style.animation = 'none'; container.offsetHeight; container.style.animation = 'fadeIn 0.35s ease';
    document.getElementById('teachTitle').textContent = step.title;
    document.getElementById('teachBody').innerHTML = step.body;
}

function renderQuiz(step) {
    const container = document.getElementById('quizStep');
    container.style.display = 'block';
    container.style.animation = 'none'; container.offsetHeight; container.style.animation = 'fadeIn 0.35s ease';
    document.getElementById('quizQuestion').textContent = step.question;
    document.getElementById('quizNext').style.display = 'none';
    document.getElementById('xpPopup').className = 'xp-popup';
    document.getElementById('xpPopup').textContent = '';
    const feedback = document.getElementById('quizFeedback');
    feedback.className = 'quiz-feedback'; feedback.textContent = '';
    const letters = ['A', 'B', 'C', 'D'];
    document.getElementById('quizOptions').innerHTML = step.options.map((opt, i) => `
        <button class="quiz-option" onclick="selectAnswer(${i}, ${step.correct})" data-index="${i}">
            <span class="option-letter">${letters[i]}</span><span>${opt}</span>
        </button>`).join('');
}

function selectAnswer(selected, correct) {
    const buttons = document.querySelectorAll('.quiz-option');
    const step = lessons[currentLesson].steps[currentStep];
    buttons.forEach(btn => { btn.classList.add('disabled'); btn.onclick = null; });
    buttons[correct].classList.add('correct');
    if (selected !== correct) buttons[selected].classList.add('incorrect');
    const feedback = document.getElementById('quizFeedback');
    quizTotal++;
    let xpGained = 0;
    if (selected === correct) {
        quizScore++; streak++;
        xpGained = XP_CORRECT + (Math.min(streak - 1, 5) * XP_STREAK_BONUS);
        feedback.className = 'quiz-feedback correct show';
        feedback.textContent = 'Correct! ' + step.explanation;
    } else {
        streak = 0;
        feedback.className = 'quiz-feedback incorrect show';
        feedback.textContent = 'Not quite. ' + step.explanation;
    }
    updateStreak();
    if (xpGained > 0) {
        lessonXPEarned += xpGained;
        addXP(xpGained);
        const popup = document.getElementById('xpPopup');
        popup.textContent = `+${xpGained} XP${streak > 1 ? ` (${streak}x streak!)` : ''}`;
        popup.className = 'xp-popup show';
    }
    document.getElementById('quizNext').style.display = 'inline-flex';
}

function updateStreak() {
    const display = document.getElementById('streakDisplay');
    if (!display) return;
    if (streak > 0) {
        display.style.display = 'flex';
        document.getElementById('streakCount').textContent = streak;
        display.classList.remove('pop'); display.offsetHeight; display.classList.add('pop');
    } else {
        display.style.display = 'none';
    }
}

function addXP(amount) {
    const state = loadState();
    state.xp += amount;
    saveState('pm_xp', state.xp);
}

function nextStep() {
    currentStep++;
    if (currentStep >= lessons[currentLesson].steps.length) showComplete();
    else renderStep();
}

function showComplete() {
    document.getElementById('teachStep').style.display = 'none';
    document.getElementById('quizStep').style.display = 'none';
    document.getElementById('completeStep').style.display = 'block';
    document.getElementById('progressFill').style.width = '100%';
    const pct = quizTotal > 0 ? Math.round((quizScore / quizTotal) * 100) : 100;
    lessonXPEarned += XP_LESSON_COMPLETE;
    addXP(XP_LESSON_COMPLETE);
    document.getElementById('statScore').textContent = `${quizScore}/${quizTotal}`;
    document.getElementById('statPercent').textContent = `${pct}%`;
    document.getElementById('statXP').textContent = `+${lessonXPEarned}`;
    const state = loadState();
    const prevBest = state.completedLessons[currentLesson];
    if (prevBest === undefined || pct > prevBest) {
        state.completedLessons[currentLesson] = pct;
        saveState('pm_completed', state.completedLessons);
    }
    const unlockMsg = document.getElementById('unlockMessage');
    const nextExists = currentLesson < lessons.length - 1;
    if (nextExists) {
        if (pct >= UNLOCK_THRESHOLD) {
            unlockMsg.textContent = '\u{1F513} Next lesson unlocked!';
            unlockMsg.className = 'unlock-message unlocked show';
        } else {
            unlockMsg.textContent = `Score ${UNLOCK_THRESHOLD}% or higher to unlock the next lesson.`;
            unlockMsg.className = 'unlock-message locked show';
        }
    } else {
        unlockMsg.textContent = pct >= UNLOCK_THRESHOLD ? '\u{1F389} All lessons complete!' : '';
        unlockMsg.className = 'unlock-message' + (pct >= UNLOCK_THRESHOLD ? ' unlocked show' : '');
    }
    const nextBtn = document.getElementById('nextLessonBtn');
    nextBtn.style.display = nextExists && pct >= UNLOCK_THRESHOLD ? 'inline-flex' : 'none';
}

function retakeLesson() { startLesson(currentLesson); }

function goHome() {
    document.getElementById('navBar').style.display = '';
    switchView('home');
}

function goNextLesson() {
    if (currentLesson < lessons.length - 1) startLesson(currentLesson + 1);
}

// ========== SETTINGS ==========
function toggleSettings() {
    document.getElementById('settingsPanel').classList.toggle('open');
}
function setTheme(theme) { applyTheme(theme); saveState('pm_theme', theme); initParticles(); }
function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    document.querySelectorAll('.theme-swatch').forEach(s => s.classList.toggle('active', s.dataset.theme === theme));
}
function setMode(mode) { applyMode(mode); saveState('pm_mode', mode); }
function applyMode(mode) {
    document.documentElement.setAttribute('data-mode', mode);
    document.getElementById('darkModeBtn').classList.toggle('active', mode === 'dark');
    document.getElementById('lightModeBtn').classList.toggle('active', mode === 'light');
}
function setFontSize(size) { applyFontSize(size); saveState('pm_fontsize', size); }
function applyFontSize(size) {
    document.documentElement.setAttribute('data-fontsize', size);
    document.getElementById('fontSmall').classList.toggle('active', size === 'small');
    document.getElementById('fontMedium').classList.toggle('active', size === 'medium');
    document.getElementById('fontLarge').classList.toggle('active', size === 'large');
}
function resetProgress() {
    if (!confirm('Reset all lesson progress and XP?')) return;
    localStorage.removeItem('pm_completed');
    localStorage.removeItem('pm_xp');
    toggleSettings();
    if (currentView === 'home') renderHome();
    else if (currentView === 'learn') renderLanding();
}

// ========== PARTICLES ==========
function initParticles() {
    const canvas = document.getElementById('particleCanvas');
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animFrame;
    function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }
    resize();
    window.addEventListener('resize', resize);
    const style = getComputedStyle(document.documentElement);
    const colorStr = style.getPropertyValue('--particle-color').trim();
    const [r, g, b] = colorStr.split(',').map(Number);
    const count = Math.min(40, Math.floor(window.innerWidth / 30));
    particles = [];
    for (let i = 0; i < count; i++) {
        particles.push({
            x: Math.random() * canvas.width, y: Math.random() * canvas.height,
            vx: (Math.random() - 0.5) * 0.3, vy: (Math.random() - 0.5) * 0.3,
            size: Math.random() * 2 + 0.5, alpha: Math.random() * 0.3 + 0.05,
        });
    }
    if (animFrame) cancelAnimationFrame(animFrame);
    function draw() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        particles.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0) p.x = canvas.width; if (p.x > canvas.width) p.x = 0;
            if (p.y < 0) p.y = canvas.height; if (p.y > canvas.height) p.y = 0;
            ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${p.alpha})`; ctx.fill();
        });
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x, dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath(); ctx.moveTo(particles[i].x, particles[i].y); ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${0.04 * (1 - dist / 120)})`; ctx.lineWidth = 0.5; ctx.stroke();
                }
            }
        }
        animFrame = requestAnimationFrame(draw);
    }
    draw();
}

// ========== GO ==========
init();
