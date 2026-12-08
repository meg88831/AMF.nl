// Globale foutafhandeling zodat de app stabiel blijft
window.addEventListener('error', (e) => {
    console.warn('Afgevangen melding:', e.message);
});

// =====================================================================
// 1. LANDINGSPAGINA & HOOFDNAVIGATIE
// =====================================================================
let currentView = 'dashboard';
let viewHistory = [];
let userXP = 120;
let studyStreak = 2;
let totalGamePoints = 0.0;
let subwayBestCoins = 0;
const TARGET_POINTS_FOR_SUBWAY = 10.0;

function updateBackButtonUI() {
    const backBtn = document.getElementById('globalBackBtn');
    if (!backBtn) return;

    const inSubway = !document.getElementById('subway-game-wrapper')?.classList.contains('hidden');
    const inActiveChapter = currentView === 'gamen' && !document.getElementById('game-play-screen')?.classList.contains('hidden');

    if (viewHistory.length > 0 || inSubway || inActiveChapter) {
        backBtn.classList.remove('hidden');
        backBtn.classList.add('inline-flex');
    } else {
        backBtn.classList.add('hidden');
        backBtn.classList.remove('inline-flex');
    }
}

function goBack() {
    const subwayVisible = !document.getElementById('subway-game-wrapper')?.classList.contains('hidden');
    if (subwayVisible) {
        returnToMathAfterSubway();
        updateBackButtonUI();
        return;
    }

    const playScreenVisible = !document.getElementById('game-play-screen')?.classList.contains('hidden');
    if (currentView === 'gamen' && playScreenVisible) {
        openChapterSelection();
        updateBackButtonUI();
        return;
    }

    const previousView = viewHistory.pop() || 'dashboard';
    navigateTo(previousView, true);
}

function enterFiowisApp(targetView = 'dashboard') {
    document.getElementById('landingPage').classList.add('hidden');
    const appShell = document.getElementById('appShell');
    appShell.classList.remove('hidden');
    appShell.classList.add('flex');
    window.scrollTo({ top: 0, behavior: 'instant' });
    navigateTo(targetView);
}

function showLandingPage() {
    stopQuestionTimer();
    stopSubwayRunner();
    const appShell = document.getElementById('appShell');
    appShell.classList.add('hidden');
    appShell.classList.remove('flex');
    document.getElementById('landingPage').classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function navigateTo(viewName, isGoingBack = false) {
    try {
        if (!isGoingBack && currentView && currentView !== viewName) {
            viewHistory.push(currentView);
        }
        currentView = viewName;

        ['dashboard', 'opdrachten', 'tools', '3d', 'gamen', 'pomodoro'].forEach(v => {
            const el = document.getElementById(`view-${v}`);
            if (el) el.classList.add('hidden');
        });

        const target = document.getElementById(`view-${viewName}`);
        if (target) target.classList.remove('hidden');

        // Update desktop navigatie-pills
        document.querySelectorAll('.nav-pill').forEach(btn => {
            btn.classList.remove('bg-fiowis-primary', 'text-white');
            btn.classList.add('text-gray-300');
        });
        const activeNav = document.getElementById(`nav-btn-${viewName}`);
        if (activeNav) {
            activeNav.classList.add('bg-fiowis-primary', 'text-white');
            activeNav.classList.remove('text-gray-300');
        }

        // Update mobiele navigatie-pills
        document.querySelectorAll('.m-nav-pill').forEach(btn => {
            btn.classList.remove('bg-fiowis-primary', 'text-white');
            btn.classList.add('text-gray-300');
        });
        const activeMNav = document.getElementById(`m-nav-${viewName}`);
        if (activeMNav) {
            activeMNav.classList.add('bg-fiowis-primary', 'text-white');
            activeMNav.classList.remove('text-gray-300');
        }

        if (viewName === 'dashboard') {
            randomizeChickPosition();
        }
        if (viewName === 'tools') {
            closeAllToolWidgets();
            switchTool(currentToolTab || 'passer');
        }
        if (viewName === 'opdrachten') {
            closeAllToolWidgets();
        }
        if (viewName === '3d') {
            setTimeout(() => { init3DScene(); resize3DScene(); }, 30);
        }
        if (viewName === 'gamen') {
            const subwayVisible = !document.getElementById('subway-game-wrapper')?.classList.contains('hidden');
            if (!subwayVisible) {
                openChapterSelection();
            }
        }
        if (viewName !== 'gamen') {
            stopQuestionTimer();
            stopSubwayRunner();
        }

        updateBackButtonUI();
        window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
        console.warn('Navigatiefout opgevangen:', err);
    }
}

function addXP(amount) {
    userXP += amount;
    const el = document.getElementById('header-xp');
    if (el) el.textContent = `${userXP} XP`;
}

function showModal(title, message, iconClass = 'fa-solid fa-circle-info') {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalMessage').textContent = message;
    document.getElementById('modalIcon').innerHTML = `<i class="${iconClass}"></i>`;
    document.getElementById('customModal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('customModal').classList.add('hidden');
}

function updateStreakUI() {
    const badgeText = document.getElementById('streakCountText');
    const detailText = document.getElementById('pomoStreakDetail');
    if (badgeText) badgeText.textContent = `${studyStreak}d`;
    if (detailText) detailText.textContent = `${studyStreak} dagen`;
}

// =====================================================================
// 2. EXTRA OPDRACHTEN LOGICA
// =====================================================================
let currentPracticeCategory = 'algebra';
let currentPracticeIndex = 0;
let practiceScore = 0;

const PRACTICE_QUESTIONS = {
    algebra: [
        {
            q: "Los op: 4x + 6 = 26",
            hint: "Tip: Haal eerst 6 van beide kanten af.",
            prefix: "x =",
            ans: ["5"],
            steps: [
                "1. Haal 6 van beide kanten af: 4x = 26 − 6 = 20",
                "2. Deel beide kanten door 4: x = 20 / 4",
                "3. Antwoord: x = 5"
            ]
        },
        {
            q: "Werk de haakjes weg en herleid: 3(2x − 4) + 5x",
            hint: "Tip: Vermenigvuldig eerst 3 met 2x en met −4.",
            prefix: "Uitkomst:",
            ans: ["11x-12", "11x - 12"],
            steps: [
                "1. Werk de haakjes weg: 3 · 2x − 3 · 4 = 6x − 12",
                "2. Tel de gelijksoortige termen op: 6x + 5x − 12 = 11x − 12"
            ]
        },
        {
            q: "Los op met de balansmethode: 7x − 9 = 3x + 11",
            hint: "Tip: Haal eerst 3x van beide kanten af.",
            prefix: "x =",
            ans: ["5"],
            steps: [
                "1. Haal 3x van beide kanten af: 4x − 9 = 11",
                "2. Tel aan beide kanten 9 op: 4x = 20",
                "3. Deel door 4: x = 5"
            ]
        },
        {
            q: "Herleid: (a + 4)(a + 6)",
            hint: "Tip: Gebruik de papegaaienbek (elk deel met elk deel vermenigvuldigen).",
            prefix: "Uitkomst:",
            ans: ["a^2+10a+24", "a²+10a+24", "a² + 10a + 24"],
            steps: [
                "1. Vermenigvuldig: a·a + a·6 + 4·a + 4·6 = a² + 6a + 4a + 24",
                "2. Neem samen: a² + 10a + 24"
            ]
        }
    ],
    meetkunde: [
        {
            q: "Bereken de oppervlakte van een driehoek met zijde 12 cm en bijbehorende hoogte 7 cm.",
            hint: "Tip: Oppervlakte driehoek = 0,5 × zijde × hoogte.",
            prefix: "Opp =",
            ans: ["42", "42cm2", "42cm²"],
            steps: [
                "1. Formule: Oppervlakte = 0,5 × zijde × bijbehorende hoogte",
                "2. Invullen: 0,5 × 12 × 7 = 6 × 7 = 42 cm²"
            ]
        },
        {
            q: "In driehoek ABC is ∠A = 48° en ∠B = 67°. Hoe groot is ∠C (in graden)?",
            hint: "Tip: De drie hoeken van een driehoek zijn samen altijd 180°.",
            prefix: "∠C =",
            ans: ["65", "65°"],
            steps: [
                "1. Hoekensom driehoek = 180°",
                "2. ∠C = 180° − 48° − 67° = 65°"
            ]
        },
        {
            q: "Een balk is 10 cm lang, 4 cm breed en 3 cm hoog. Wat is de totale oppervlakte (in cm²)?",
            hint: "Tip: Een balk heeft 6 rechthoekige grensvlakken (2 van elk formaat).",
            prefix: "Opp =",
            ans: ["164", "164cm2", "164cm²"],
            steps: [
                "1. Onder & boven: 2 × (10 × 4) = 80 cm²",
                "2. Voor & achter: 2 × (10 × 3) = 60 cm²",
                "3. Links & rechts: 2 × (4 × 3) = 24 cm²",
                "4. Totaal: 80 + 60 + 24 = 164 cm²"
            ]
        },
        {
            q: "Een parallellogram heeft zijde 9 cm en bijbehorende hoogte 6 cm. Wat is de oppervlakte?",
            hint: "Tip: Oppervlakte parallellogram = zijde × bijbehorende hoogte.",
            prefix: "Opp =",
            ans: ["54", "54cm2", "54cm²"],
            steps: [
                "1. Formule: Oppervlakte = zijde × bijbehorende hoogte",
                "2. Berekening: 9 × 6 = 54 cm²"
            ]
        }
    ],
    breuken: [
        {
            q: "Een jas van €80 krijgt 25% korting. Wat is de nieuwe prijs in euro's?",
            hint: "Tip: 25% korting betekent dat je nog 75% (0,75) betaalt.",
            prefix: "€",
            ans: ["60", "60,00", "60.00"],
            steps: [
                "1. Factor bij 25% korting: 1 − 0,25 = 0,75",
                "2. Nieuwe prijs: 0,75 × €80 = €60"
            ]
        },
        {
            q: "De prijs van een kaartje stijgt van €20 naar €25. Hoeveel procent is de toename?",
            hint: "Tip: (nieuw − oud) / oud × 100%.",
            prefix: "Toename:",
            ans: ["25", "25%"],
            steps: [
                "1. Verschil: 25 − 20 = €5",
                "2. Percentage: (5 / 20) × 100% = 0,25 × 100% = 25%"
            ]
        },
        {
            q: "Bereken: 2/3 + 1/6 (schrijf als vereenvoudigde breuk, bijv. 5/6)",
            hint: "Tip: Maak de breuken eerst gelijknamig (noemer 6).",
            prefix: "Uitkomst:",
            ans: ["5/6"],
            steps: [
                "1. Maak gelijknamig: 2/3 = 4/6",
                "2. Tel op: 4/6 + 1/6 = 5/6"
            ]
        },
        {
            q: "In een cirkeldiagram kiest 40% voor voetbal. Hoeveel graden is deze sectorhoek?",
            hint: "Tip: Een hele cirkel is 360°.",
            prefix: "Hoek:",
            ans: ["144", "144°"],
            steps: [
                "1. Bereken 40% van 360°: 0,40 × 360° = 144°"
            ]
        }
    ]
};

function setPracticeCategory(cat) {
    currentPracticeCategory = PRACTICE_QUESTIONS[cat] ? cat : 'algebra';
    currentPracticeIndex = 0;

    ['algebra', 'meetkunde', 'breuken'].forEach(c => {
        const btn = document.getElementById(`cat-btn-${c}`);
        if (!btn) return;
        btn.className = (c === currentPracticeCategory)
            ? "cat-btn px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-fiowis-primary text-white transition-all"
            : "cat-btn px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/5 text-gray-300 hover:bg-white/10 transition-all";
    });

    loadPracticeQuestion();
}

function loadPracticeQuestion() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    const catLabel = currentPracticeCategory.charAt(0).toUpperCase() + currentPracticeCategory.slice(1);

    document.getElementById('practice-badge').textContent = `${catLabel} • Opdracht ${(currentPracticeIndex % list.length) + 1}/${list.length}`;
    document.getElementById('practice-question').textContent = item.q;
    document.getElementById('practice-hint').textContent = item.hint;
    document.getElementById('practice-prefix').textContent = item.prefix;
    document.getElementById('practice-input').value = '';
    document.getElementById('practice-feedback').classList.add('hidden');
}

function checkPracticeAnswer(e) {
    if (e) e.preventDefault();
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    const inputEl = document.getElementById('practice-input');
    const feedbackEl = document.getElementById('practice-feedback');
    const iconEl = document.getElementById('feedback-icon');
    const titleEl = document.getElementById('feedback-title');
    const stepsEl = document.getElementById('feedback-steps');

    const raw = (inputEl?.value || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!raw) return;

    const normalizedAnswers = item.ans.map(a => a.toLowerCase().replace(/\s+/g, ''));
    const isCorrect = normalizedAnswers.includes(raw);

    feedbackEl.classList.remove('hidden', 'bg-emerald-500/10', 'border-emerald-500/40', 'bg-rose-500/10', 'border-rose-500/40');

    if (isCorrect) {
        practiceScore++;
        addXP(15);
        document.getElementById('practice-score').textContent = practiceScore;

        feedbackEl.classList.add('bg-emerald-500/10', 'border-emerald-500/40');
        iconEl.className = "w-8 h-8 rounded-full flex items-center justify-center text-sm bg-emerald-500/20 text-emerald-400";
        iconEl.innerHTML = '<i class="fa-solid fa-check"></i>';
        titleEl.className = "font-bold text-base text-emerald-300";
        titleEl.textContent = "Helemaal goed! (+15 XP)";
    } else {
        feedbackEl.classList.add('bg-rose-500/10', 'border-rose-500/40');
        iconEl.className = "w-8 h-8 rounded-full flex items-center justify-center text-sm bg-rose-500/20 text-rose-400";
        iconEl.innerHTML = '<i class="fa-solid fa-xmark"></i>';
        titleEl.className = "font-bold text-base text-rose-300";
        titleEl.textContent = `Niet helemaal — het juiste antwoord is ${item.ans[0]}`;
    }

    stepsEl.innerHTML = item.steps.map(s => `<p>${s}</p>`).join('');
}

function nextPracticeQuestion() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    currentPracticeIndex = (currentPracticeIndex + 1) % list.length;
    loadPracticeQuestion();
}

function askTutorAboutCurrentPractice() {
    const list = PRACTICE_QUESTIONS[currentPracticeCategory] || PRACTICE_QUESTIONS.algebra;
    const item = list[currentPracticeIndex % list.length];
    openTutorModal();
    sendSuggestedQuestion(`Kun je deze opdracht uitleggen: ${item.q}`);
}

// =====================================================================
// 3. WISKUNDE TOOLS (PASSER, GRAFIEKENPLOTTER, ABC, PYTHAGORAS)
// =====================================================================
let currentToolTab = 'passer';

function switchTool(toolName) {
    currentToolTab = toolName;
    ['passer', 'graph', 'abc', 'pythagoras'].forEach(t => {
        const panel = document.getElementById(`tool-panel-${t}`);
        const tab = document.getElementById(`tool-tab-${t}`);
        if (panel) panel.classList.add('hidden');
        if (tab) {
            tab.className = "px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-white/5 text-gray-300 hover:bg-white/10 transition-all";
        }
    });

    const activePanel = document.getElementById(`tool-panel-${toolName}`);
    const activeTab = document.getElementById(`tool-tab-${toolName}`);
    if (activePanel) activePanel.classList.remove('hidden');
    if (activeTab) {
        activeTab.className = "px-4 py-2.5 rounded-full text-xs sm:text-sm font-bold bg-fiowis-primary text-white transition-all";
    }

    if (toolName === 'graph') setTimeout(drawGraph, 40);
    if (toolName === 'passer') setTimeout(() => { resizeCompassCanvas(); renderCompassCanvas(); }, 40);
}

// --- 3A. Virtuele Passer ---
const PX_PER_CM = 30;
const compassToolState = {
    zoom: 1.0,
    anchored: false,
    anchorX: 0,
    anchorY: 0,
    radiusCm: 4.0,
    color: '#38bdf8',
    thickness: 3,
    currentAngleRad: 0,
    isDraggingArm: false,
    lastAngleRad: null,
    drawnArcs: [],
    activeArc: null,
    animatingCircle: false
};

function getPasserCanvasMetrics() {
    const canvas = document.getElementById('compassCanvas');
    const scale = PX_PER_CM * compassToolState.zoom;
    return { canvas, scale, originX: canvas.width / 2, originY: canvas.height / 2 };
}

function resizeCompassCanvas() {
    const container = document.getElementById('canvasContainer');
    const canvas = document.getElementById('compassCanvas');
    if (!container || !canvas) return;
    canvas.width = container.clientWidth || 700;
    canvas.height = container.clientHeight || 440;
    renderCompassCanvas();
}

function updateCompassCalculations() {
    const r = compassToolState.radiusCm;
    document.getElementById('calcPerimeter').textContent = `${(2 * Math.PI * r).toFixed(1)} cm`;
    document.getElementById('calcArea').textContent = `${(Math.PI * r * r).toFixed(1)} cm²`;
    const deg = Math.round(((compassToolState.currentAngleRad * 180 / Math.PI) % 360 + 360) % 360);
    document.getElementById('calcAngle').textContent = `${deg}°`;
    document.getElementById('needleCoordDisplay').textContent = `(${compassToolState.anchorX.toFixed(1)}, ${compassToolState.anchorY.toFixed(1)})`;
}

function updateCompassRadius(sliderVal) {
    const cm = Math.max(0.5, Math.min(20, parseFloat(sliderVal) / PX_PER_CM));
    compassToolState.radiusCm = Math.round(cm * 10) / 10;
    document.getElementById('compassRadiusInput').value = compassToolState.radiusCm.toFixed(1);
    updateCompassCalculations();
    renderCompassCanvas();
}

function updateCompassRadiusCm(cmVal) {
    let cm = parseFloat(cmVal);
    if (isNaN(cm)) return;
    cm = Math.max(0.5, Math.min(20, cm));
    compassToolState.radiusCm = cm;
    document.getElementById('compassRadius').value = Math.round(cm * PX_PER_CM);
    updateCompassCalculations();
    renderCompassCanvas();
}

function setCompassColor(hex) {
    compassToolState.color = hex;
    renderCompassCanvas();
}

function changePasserZoom(delta) {
    compassToolState.zoom = Math.max(0.4, Math.min(2.5, Math.round((compassToolState.zoom + delta) * 10) / 10));
    document.getElementById('passerZoomDisplay').textContent = `${Math.round(compassToolState.zoom * 100)}%`;
    renderCompassCanvas();
}

function resetPasserZoom() {
    compassToolState.zoom = 1.0;
    document.getElementById('passerZoomDisplay').textContent = '100%';
    renderCompassCanvas();
}

function unanchorCompass() {
    compassToolState.anchored = false;
    compassToolState.isDraggingArm = false;
    compassToolState.activeArc = null;
    document.getElementById('unanchorBtn').classList.add('hidden');
    document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-hand-pointer mr-1.5"></i> Klik op het assenstelsel om de passer te verankeren!`;
    renderCompassCanvas();
}

function clearCompassCanvas() {
    compassToolState.drawnArcs = [];
    compassToolState.activeArc = null;
    renderCompassCanvas();
}

function autoDrawFullCircle() {
    if (!compassToolState.anchored) {
        compassToolState.anchored = true;
        compassToolState.anchorX = 0;
        compassToolState.anchorY = 0;
        document.getElementById('unanchorBtn').classList.remove('hidden');
        document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-rotate mr-1.5"></i> Sleep rond het middelpunt om een boog te tekenen!`;
    }
    if (compassToolState.animatingCircle) return;
    compassToolState.animatingCircle = true;

    const startAng = compassToolState.currentAngleRad;
    let progress = 0;
    const newArc = {
        cxCm: compassToolState.anchorX,
        cyCm: compassToolState.anchorY,
        rCm: compassToolState.radiusCm,
        startAngle: startAng,
        endAngle: startAng,
        anticlockwise: false,
        color: compassToolState.color,
        thickness: compassToolState.thickness
    };
    compassToolState.drawnArcs.push(newArc);

    function step() {
        progress += 0.16;
        if (progress >= Math.PI * 2) {
            newArc.endAngle = startAng + Math.PI * 2;
            compassToolState.currentAngleRad = startAng;
            compassToolState.animatingCircle = false;
            updateCompassCalculations();
            renderCompassCanvas();
            return;
        }
        newArc.endAngle = startAng + progress;
        compassToolState.currentAngleRad = newArc.endAngle;
        updateCompassCalculations();
        renderCompassCanvas();
        requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
}

function renderCompassCanvas() {
    const canvas = document.getElementById('compassCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const { scale, originX, originY } = getPasserCanvasMetrics();

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Raster & Assen
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = originX % scale; x < canvas.width; x += scale) {
        ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height);
    }
    for (let y = originY % scale; y < canvas.height; y += scale) {
        ctx.moveTo(0, y); ctx.lineTo(canvas.width, y);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, originY); ctx.lineTo(canvas.width, originY);
    ctx.moveTo(originX, 0); ctx.lineTo(originX, canvas.height);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.font = '11px Inter, sans-serif';
    for (let i = -15; i <= 15; i++) {
        if (i === 0) continue;
        const px = originX + i * scale;
        const py = originY - i * scale;
        if (px > 12 && px < canvas.width - 12) ctx.fillText(String(i), px - 4, originY + 14);
        if (py > 12 && py < canvas.height - 12) ctx.fillText(String(i), originX + 6, py + 4);
    }

    // Getekende bogen
    const allArcs = compassToolState.activeArc ? [...compassToolState.drawnArcs, compassToolState.activeArc] : compassToolState.drawnArcs;
    allArcs.forEach(arc => {
        const cx = originX + arc.cxCm * scale;
        const cy = originY - arc.cyCm * scale;
        ctx.save();
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = arc.thickness;
        ctx.beginPath();
        ctx.arc(cx, cy, arc.rCm * scale, arc.startAngle, arc.endAngle, arc.anticlockwise);
        ctx.stroke();
        ctx.fillStyle = arc.color;
        ctx.beginPath();
        ctx.arc(cx, cy, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    });

    // Virtuele Passer
    if (compassToolState.anchored) {
        const nx = originX + compassToolState.anchorX * scale;
        const ny = originY - compassToolState.anchorY * scale;
        const rPx = compassToolState.radiusCm * scale;
        const px = nx + Math.cos(compassToolState.currentAngleRad) * rPx;
        const py = ny + Math.sin(compassToolState.currentAngleRad) * rPx;

        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.4)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(nx, ny); ctx.lineTo(px, py);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 12px Inter, sans-serif';
        ctx.fillText(`r = ${compassToolState.radiusCm.toFixed(1)} cm`, (nx + px) / 2 + 6, (ny + py) / 2 - 8);

        const hingeX = (nx + px) / 2;
        const hingeY = (ny + py) / 2 - Math.max(85, rPx * 0.7);

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(hingeX, hingeY); ctx.lineTo(nx, ny);
        ctx.moveTo(hingeX, hingeY); ctx.lineTo(px, py);
        ctx.stroke();

        ctx.fillStyle = '#7c5dfa';
        ctx.beginPath();
        ctx.arc(hingeX, hingeY, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(nx, ny, 5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = compassToolState.color;
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function setupCompassEvents() {
    const canvas = document.getElementById('compassCanvas');
    if (!canvas) return;

    const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return {
            x: (clientX - rect.left) * (canvas.width / rect.width),
            y: (clientY - rect.top) * (canvas.height / rect.height)
        };
    };

    const handleDown = (e) => {
        const pos = getPos(e);
        const { scale, originX, originY } = getPasserCanvasMetrics();

        if (!compassToolState.anchored) {
            compassToolState.anchorX = Math.round(((pos.x - originX) / scale) * 2) / 2;
            compassToolState.anchorY = Math.round(((originY - pos.y) / scale) * 2) / 2;
            compassToolState.anchored = true;
            compassToolState.currentAngleRad = 0;
            document.getElementById('unanchorBtn').classList.remove('hidden');
            document.getElementById('passerStatusBadge').innerHTML = `<i class="fa-solid fa-rotate mr-1.5"></i> Sleep rond het middelpunt om een boog te tekenen!`;
            updateCompassCalculations();
            renderCompassCanvas();
        } else {
            const nx = originX + compassToolState.anchorX * scale;
            const ny = originY - compassToolState.anchorY * scale;
            const angle = Math.atan2(pos.y - ny, pos.x - nx);
            compassToolState.isDraggingArm = true;
            compassToolState.currentAngleRad = angle;
            compassToolState.lastAngleRad = angle;
            compassToolState.activeArc = {
                cxCm: compassToolState.anchorX,
                cyCm: compassToolState.anchorY,
                rCm: compassToolState.radiusCm,
                startAngle: angle,
                endAngle: angle,
                anticlockwise: false,
                color: compassToolState.color,
                thickness: compassToolState.thickness
            };
            renderCompassCanvas();
        }
    };

    const handleMove = (e) => {
        if (!compassToolState.anchored || !compassToolState.isDraggingArm) return;
        if (e.cancelable) e.preventDefault();
        const pos = getPos(e);
        const { scale, originX, originY } = getPasserCanvasMetrics();
        const nx = originX + compassToolState.anchorX * scale;
        const ny = originY - compassToolState.anchorY * scale;

        const newAngle = Math.atan2(pos.y - ny, pos.x - nx);
        let delta = newAngle - compassToolState.lastAngleRad;
        if (delta > Math.PI) delta -= Math.PI * 2;
        if (delta < -Math.PI) delta += Math.PI * 2;

        compassToolState.currentAngleRad += delta;
        compassToolState.lastAngleRad = newAngle;

        if (compassToolState.activeArc) {
            compassToolState.activeArc.endAngle = compassToolState.currentAngleRad;
            compassToolState.activeArc.anticlockwise = compassToolState.activeArc.endAngle < compassToolState.activeArc.startAngle;
        }
        updateCompassCalculations();
        renderCompassCanvas();
    };

    const handleUp = () => {
        if (compassToolState.isDraggingArm && compassToolState.activeArc) {
            if (Math.abs(compassToolState.activeArc.endAngle - compassToolState.activeArc.startAngle) > 0.02) {
                compassToolState.drawnArcs.push(compassToolState.activeArc);
            }
            compassToolState.activeArc = null;
        }
        compassToolState.isDraggingArm = false;
        renderCompassCanvas();
    };

    canvas.addEventListener('mousedown', handleDown);
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    canvas.addEventListener('touchstart', handleDown, { passive: false });
    window.addEventListener('touchmove', handleMove, { passive: false });
    window.addEventListener('touchend', handleUp);
}

// --- 3B. Grafiekenplotter, ABC & Pythagoras ---
function buildSafeMathFn(expr) {
    try {
        let cleaned = String(expr || '')
            .toLowerCase()
            .replace(/,/g, '.')
            .replace(/\^/g, '**')
            .replace(/(\d)([a-z(])/g, '$1*$2')
            .replace(/\b(sin|cos|tan|sqrt|abs|log|exp)\b/g, 'Math.$1')
            .replace(/\bpi\b/g, 'Math.PI');

        if (!/^[0-9x+\-*/().\sMathPIsincotaqrlgexp]+$/.test(cleaned)) return null;
        return new Function('x', `return (${cleaned});`);
    } catch (_) {
        return null;
    }
}

function setGraphPreset(formula) {
    const input = document.getElementById('graph-formula');
    if (input) {
        input.value = formula;
        drawGraph();
    }
}

function drawGraph() {
    const canvas = document.getElementById('graph-canvas');
    const input = document.getElementById('graph-formula');
    const errEl = document.getElementById('graph-error');
    if (!canvas || !input) return;

    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = Math.min(w, h) / 16;

    ctx.fillStyle = '#0B0B12';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    for (let gx = cx % scale; gx < w; gx += scale) {
        ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    }
    for (let gy = cy % scale; gy < h; gy += scale) {
        ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
    }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();

    const fn = buildSafeMathFn(input.value);
    if (!fn) {
        if (errEl) {
            errEl.textContent = "Ongeldige formule. Gebruik bijvoorbeeld: 2*x + 1 of 0.5*x^2 - 3";
            errEl.classList.remove('hidden');
        }
        return;
    }
    if (errEl) errEl.classList.add('hidden');

    ctx.strokeStyle = '#8B5CF6';
    ctx.lineWidth = 3;
    ctx.beginPath();
    let started = false;
    for (let px = 0; px <= w; px += 2) {
        const xVal = (px - cx) / scale;
        let yVal;
        try { yVal = fn(xVal); } catch (_) { yVal = NaN; }
        if (typeof yVal === 'number' && isFinite(yVal)) {
            const py = cy - yVal * scale;
            if (py >= -h && py <= h * 2) {
                if (!started) { ctx.moveTo(px, py); started = true; }
                else { ctx.lineTo(px, py); }
            } else { started = false; }
        } else { started = false; }
    }
    ctx.stroke();
}

function solveABC() {
    const a = parseFloat(document.getElementById('abc-a')?.value);
    const b = parseFloat(document.getElementById('abc-b')?.value);
    const c = parseFloat(document.getElementById('abc-c')?.value);
    const resEl = document.getElementById('abc-result');
    if (!resEl) return;

    if (isNaN(a) || isNaN(b) || isNaN(c)) {
        resEl.innerHTML = `<p class="text-sm text-gray-400">Vul geldige getallen in voor a, b en c.</p>`;
        return;
    }
    if (a === 0) {
        resEl.innerHTML = `<p class="text-sm text-amber-400">Als a = 0 is het geen kwadratische vergelijking.</p>`;
        return;
    }

    const D = b * b - 4 * a * c;
    let html = `<p class="text-sm text-gray-300"><strong>Discriminant (D):</strong> b² − 4ac = (${b})² − 4 · ${a} · ${c} = <span class="text-indigo-300 font-bold">${Number(D.toFixed(4))}</span></p>`;

    if (D < 0) {
        html += `<p class="text-sm text-rose-400 font-semibold">Omdat D &lt; 0 zijn er <strong>geen oplossingen</strong>.</p>`;
    } else if (D === 0) {
        const x = -b / (2 * a);
        html += `<p class="text-sm text-emerald-400 font-semibold">Omdat D = 0 is er <strong>1 oplossing</strong>: x = ${Number(x.toFixed(4))}</p>`;
    } else {
        const x1 = (-b - Math.sqrt(D)) / (2 * a);
        const x2 = (-b + Math.sqrt(D)) / (2 * a);
        html += `<p class="text-sm text-emerald-400 font-semibold">Omdat D &gt; 0 zijn er <strong>2 oplossingen</strong>: x₁ = ${Number(x1.toFixed(4))} en x₂ = ${Number(x2.toFixed(4))}</p>`;
    }
    resEl.innerHTML = html;
}

function solvePythagoras() {
    const aRaw = document.getElementById('pyth-a')?.value.trim();
    const bRaw = document.getElementById('pyth-b')?.value.trim();
    const cRaw = document.getElementById('pyth-c')?.value.trim();
    const resEl = document.getElementById('pyth-result');
    if (!resEl) return;

    const a = aRaw !== '' ? parseFloat(aRaw) : null;
    const b = bRaw !== '' ? parseFloat(bRaw) : null;
    const c = cRaw !== '' ? parseFloat(cRaw) : null;

    const filledCount = [a, b, c].filter(v => v !== null && !isNaN(v) && v > 0).length;
    if (filledCount !== 2) {
        resEl.innerHTML = `<p class="text-sm text-gray-400">Vul precies <strong>twee</strong> positieve zijden in en laat de onbekende zijde leeg.</p>`;
        return;
    }

    if (c === null) {
        const ansC = Math.sqrt(a * a + b * b);
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. c² = a² + b² = ${a}² + ${b}² = ${Number((a * a + b * b).toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Schuine zijde c = √${Number((a * a + b * b).toFixed(4))} ≈ ${Number(ansC.toFixed(2))}</p>`;
    } else if (a === null) {
        if (c <= b) { resEl.innerHTML = `<p class="text-sm text-rose-400">Schuine zijde c moet langer zijn dan b.</p>`; return; }
        const diff = c * c - b * b;
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. a² = c² − b² = ${c}² − ${b}² = ${Number(diff.toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Rechthoekszijde a = √${Number(diff.toFixed(4))} ≈ ${Number(Math.sqrt(diff).toFixed(2))}</p>`;
    } else if (b === null) {
        if (c <= a) { resEl.innerHTML = `<p class="text-sm text-rose-400">Schuine zijde c moet langer zijn dan a.</p>`; return; }
        const diff = c * c - a * a;
        resEl.innerHTML = `
            <p class="text-sm text-gray-300">1. b² = c² − a² = ${c}² − ${a}² = ${Number(diff.toFixed(4))}</p>
            <p class="text-sm text-emerald-400 font-bold">2. Rechthoekszijde b = √${Number(diff.toFixed(4))} ≈ ${Number(Math.sqrt(diff).toFixed(2))}</p>`;
    }
}

// =====================================================================
// 4. INTERACTIEVE 3D FIGUREN (THREE.JS)
// =====================================================================
let scene3D, camera3D, renderer3D, controls3D, mesh3D, wireframeMesh3D;
let current3DShape = 'cube';
let is3DWireframe = false;
let threeInitialized = false;

function init3DScene() {
    const container = document.getElementById('threeContainer');
    if (!container || threeInitialized || typeof THREE === 'undefined') return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 400;

    scene3D = new THREE.Scene();
    scene3D.background = new THREE.Color(0x0b0b14);

    camera3D = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera3D.position.set(8, 7, 10);

    renderer3D = new THREE.WebGLRenderer({ antialias: true });
    renderer3D.setSize(width, height);
    renderer3D.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.innerHTML = '';
    container.appendChild(renderer3D.domElement);

    if (typeof THREE.OrbitControls !== 'undefined') {
        controls3D = new THREE.OrbitControls(camera3D, renderer3D.domElement);
        controls3D.enableDamping = true;
        controls3D.dampingFactor = 0.06;
    }

    scene3D.add(new THREE.AmbientLight(0xffffff, 0.65));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.85);
    dirLight.position.set(10, 15, 10);
    scene3D.add(dirLight);

    const gridHelper = new THREE.GridHelper(16, 16, 0x7c5dfa, 0x1e1e2e);
    gridHelper.position.y = -3;
    scene3D.add(gridHelper);

    threeInitialized = true;
    build3DMesh();
    animate3D();
}

function resize3DScene() {
    const container = document.getElementById('threeContainer');
    if (!container || !renderer3D || !camera3D) return;
    const w = container.clientWidth || 640;
    const h = container.clientHeight || 400;
    camera3D.aspect = w / h;
    camera3D.updateProjectionMatrix();
    renderer3D.setSize(w, h);
}

function animate3D() {
    if (!threeInitialized) return;
    requestAnimationFrame(animate3D);
    if (controls3D) controls3D.update();
    if (renderer3D && scene3D && camera3D) renderer3D.render(scene3D, camera3D);
}

function change3DShape(shape) {
    current3DShape = shape;
    const param1Label = document.getElementById('param1Label');
    const param2Container = document.getElementById('param2Container');

    if (shape === 'cube') {
        param1Label.textContent = 'Breedte / Diepte (b):';
        param2Container.classList.remove('hidden');
    } else if (shape === 'sphere') {
        param1Label.textContent = 'Straal (r):';
        param2Container.classList.add('hidden');
    } else if (shape === 'pyramid') {
        param1Label.textContent = 'Grondvlak zijde (z):';
        param2Container.classList.remove('hidden');
    } else {
        param1Label.textContent = 'Straal (r):';
        param2Container.classList.remove('hidden');
    }
    update3DShapeParams();
}

function update3DShapeParams() {
    const p1 = parseFloat(document.getElementById('param1Slider').value) || 4;
    const p2 = parseFloat(document.getElementById('param2Slider').value) || 4;

    document.getElementById('param1Val').textContent = `${p1.toFixed(1)} cm`;
    document.getElementById('param2Val').textContent = `${p2.toFixed(1)} cm`;

    let volume = 0, area = 0;
    if (current3DShape === 'cube') {
        volume = p1 * p1 * p2;
        area = 2 * (p1 * p1) + 4 * (p1 * p2);
    } else if (current3DShape === 'cylinder') {
        volume = Math.PI * p1 * p1 * p2;
        area = 2 * Math.PI * p1 * p1 + 2 * Math.PI * p1 * p2;
    } else if (current3DShape === 'sphere') {
        volume = (4 / 3) * Math.PI * Math.pow(p1, 3);
        area = 4 * Math.PI * p1 * p1;
    } else if (current3DShape === 'cone') {
        const s = Math.hypot(p1, p2);
        volume = (1 / 3) * Math.PI * p1 * p1 * p2;
        area = Math.PI * p1 * p1 + Math.PI * p1 * s;
    } else if (current3DShape === 'pyramid') {
        const slant = Math.hypot(p1 / 2, p2);
        volume = (1 / 3) * p1 * p1 * p2;
        area = p1 * p1 + 2 * p1 * slant;
    }

    document.getElementById('shape3DVolume').textContent = `${volume.toFixed(2)} cm³`;
    document.getElementById('shape3DArea').textContent = `${area.toFixed(2)} cm²`;

    if (threeInitialized) build3DMesh(p1, p2);
}

function build3DMesh(p1 = 4, p2 = 4) {
    if (!scene3D) return;
    if (mesh3D) scene3D.remove(mesh3D);
    if (wireframeMesh3D) scene3D.remove(wireframeMesh3D);

    const s1 = p1 * 0.65;
    const s2 = p2 * 0.65;
    let geometry;

    if (current3DShape === 'cube') geometry = new THREE.BoxGeometry(s1, s2, s1);
    else if (current3DShape === 'cylinder') geometry = new THREE.CylinderGeometry(s1, s1, s2, 36);
    else if (current3DShape === 'sphere') geometry = new THREE.SphereGeometry(s1, 36, 24);
    else if (current3DShape === 'cone') geometry = new THREE.ConeGeometry(s1, s2, 36);
    else if (current3DShape === 'pyramid') {
        geometry = new THREE.ConeGeometry(s1 * 0.7071, s2, 4);
        geometry.rotateY(Math.PI / 4);
    }

    const material = new THREE.MeshStandardMaterial({
        color: 0x7c5dfa,
        roughness: 0.35,
        metalness: 0.15,
        wireframe: is3DWireframe,
        transparent: true,
        opacity: is3DWireframe ? 1.0 : 0.9
    });

    mesh3D = new THREE.Mesh(geometry, material);
    scene3D.add(mesh3D);

    if (!is3DWireframe) {
        const edges = new THREE.EdgesGeometry(geometry, 25);
        wireframeMesh3D = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0xe0e7ff, transparent: true, opacity: 0.6 }));
        scene3D.add(wireframeMesh3D);
    }
}

function toggle3DWireframe() {
    is3DWireframe = !is3DWireframe;
    document.getElementById('wireframeBtn').textContent = is3DWireframe ? 'Wireframe: AAN' : 'Wireframe: UIT';
    update3DShapeParams();
}

function reset3DCamera() {
    if (!camera3D) return;
    camera3D.position.set(8, 7, 10);
    if (controls3D) { controls3D.target.set(0, 0, 0); controls3D.update(); }
}

// =====================================================================
// 5. GAMEN: HOOFDSTUKKEUZE, PUNTENJACHT & GEDEELDE TOOLBOX
// =====================================================================
let selectedGameChapter = 'h1_havo';
let gameDifficulty = 1;
let gameStreak = 0;
let gameMistakesInSession = 0;
let currentGameAnswer = "";
let questionStartTime = 0;
let questionTimerInterval = null;
let lastQuestionText = "";

const CHAPTER_META = {
    h1_havo: { title: "H1 [HAVO]: Rekenen met letters" },
    h1_vmbo: { title: "H1 [VMBO-T]: Vlakke figuren" },
    h2: { title: "Hoofdstuk 2: Oppervlakte en afstand" },
    h3: { title: "Hoofdstuk 3: Formules en vergelijkingen" },
    h4: { title: "Hoofdstuk 4: Statistiek" }
};

const CHAPTER_QUESTION_BANK = {
    h1_havo: {
        1: [
            { para: "1.1 Haakjes wegwerken", q: "Herleid: (a + 3)(a + 5)", ans: "a² + 8a + 15", opts: ["a² + 8a + 15", "a² + 15a + 8", "2a + 8", "a² + 2a + 15"] },
            { para: "1.1 Haakjes wegwerken", q: "Herleid: (x + 4)(x − 4)", ans: "x² − 16", opts: ["x² − 16", "x² + 16", "x² − 8x − 16", "2x − 16"] },
            { para: "1.2 Breuken met letters", q: "Vereenvoudig de breuk: 18c / 24bc", ans: "3 / 4b", opts: ["3 / 4b", "3c / 4b", "6 / 8b", "3b / 4"] },
            { para: "1.4 Machten", q: "Herleid: x² · x⁴", ans: "x⁶", opts: ["x⁶", "x⁸", "2x⁶", "x²"] },
            { para: "1.6 Wetenschappelijke notatie", q: "Schrijf 862 000 in de wetenschappelijke notatie", ans: "8,62 · 10⁵", opts: ["8,62 · 10⁵", "86,2 · 10⁴", "8,62 · 10⁶", "0,862 · 10⁶"] }
        ],
        2: [
            { para: "1.1 Haakjes wegwerken", q: "Herleid: (a + 5)²", ans: "a² + 10a + 25", opts: ["a² + 10a + 25", "a² + 25", "a² + 5a + 25", "2a + 10"] },
            { para: "1.2 Breuken optellen", q: "Herleid: 3/x + 1/y", ans: "(3y + x) / xy", opts: ["(3y + x) / xy", "4 / (x + y)", "4 / xy", "(3x + y) / xy"] },
            { para: "1.3 Breuken delen", q: "Bereken: 3/8 : 4/5", ans: "15/32", opts: ["15/32", "12/40", "32/15", "7/13"] },
            { para: "1.4 Machten", q: "Herleid: 2a⁵ · 5a³", ans: "10a⁸", opts: ["10a⁸", "10a¹⁵", "7a⁸", "7a¹⁵"] }
        ],
        3: [
            { para: "1.1 Haakjes wegwerken", q: "Herleid: (2a − 4)² − 6a", ans: "4a² − 22a + 16", opts: ["4a² − 22a + 16", "4a² − 6a + 16", "4a² − 14a − 16", "2a² − 22a + 16"] },
            { para: "1.5 Macht van een macht", q: "Herleid: (a⁵)³ · 2a⁶", ans: "2a²¹", opts: ["2a²¹", "2a¹⁴", "2a⁹⁰", "2a¹⁵"] },
            { para: "1.6 Wetenschappelijke notatie", q: "Schrijf 0,000 000 5 in de wetenschappelijke notatie", ans: "5 · 10⁻⁷", opts: ["5 · 10⁻⁷", "5 · 10⁻⁶", "5 · 10⁷", "0,5 · 10⁻⁶"] }
        ],
        4: [
            { para: "1.1 Uitdrukkingen herleiden", q: "Herleid: (x + 3)(x − 5) − 2(x + 9)", ans: "x² − 4x − 33", opts: ["x² − 4x − 33", "x² − 2x − 33", "x² − 4x + 3", "x² + 4x − 33"] },
            { para: "1.5 Macht van een product", q: "Herleid: (−4p)⁴", ans: "256p⁴", opts: ["256p⁴", "−256p⁴", "−16p⁴", "16p⁴"] }
        ]
    },
    h1_vmbo: {
        1: [
            { para: "1.1 Namen van vlakke figuren", q: "Welke vierhoek heeft vier even lange zijden en vier rechte hoeken?", ans: "Vierkant", opts: ["Vierkant", "Ruit", "Parallellogram", "Trapezium"] },
            { para: "1.2 Hoeken in driehoeken", q: "Hoeveel graden zijn alle hoeken van een driehoek samen?", ans: "180°", opts: ["180°", "360°", "90°", "270°"] },
            { para: "1.6 Hoeken in vierhoeken", q: "Hoeveel graden zijn alle hoeken van een vierhoek samen?", ans: "360°", opts: ["360°", "180°", "540°", "240°"] }
        ],
        2: [
            { para: "1.2 Hoeken in driehoeken", q: "In △ABC is ∠A = 27° en ∠B = 98°. Bereken ∠C.", ans: "55°", opts: ["55°", "65°", "45°", "125°"] },
            { para: "1.6 Hoeken in vierhoeken", q: "In vierhoek ABCD zijn drie hoeken 112°, 90° en 63°. Bereken de vierde hoek.", ans: "95°", opts: ["95°", "85°", "105°", "75°"] }
        ],
        3: [
            { para: "1.2 Gelijkbenige driehoek", q: "In een gelijkbenige driehoek is de tophoek 126°. Hoe groot is elk van de twee basishoeken?", ans: "27°", opts: ["27°", "54°", "63°", "36°"] },
            { para: "1.6 Parallellogram", q: "In parallellogram EFGH is ∠E = 72°. Hoe groot is ∠H?", ans: "108°", opts: ["108°", "72°", "144°", "90°"] }
        ],
        4: [
            { para: "1.6 Veelhoeken", q: "Hoeveel graden zijn de hoeken van een vijfhoek samen?", ans: "540°", opts: ["540°", "360°", "720°", "450°"] }
        ]
    },
    h2: {
        1: [
            { para: "Voorkennis Eenheden", q: "Hoeveel m² is 7 hectare (7 ha)?", ans: "70 000 m²", opts: ["70 000 m²", "700 m²", "7 000 m²", "700 000 m²"] },
            { para: "2.1 Oppervlakte driehoek", q: "Welke formule hoort bij de oppervlakte van een driehoek?", ans: "0,5 × zijde × bijbehorende hoogte", opts: ["0,5 × zijde × bijbehorende hoogte", "zijde × bijbehorende hoogte", "lengte + breedte", "2 × zijde × hoogte"] }
        ],
        2: [
            { para: "2.1 Oppervlakte driehoek", q: "Bereken de oppervlakte van △DEF met zijde EF = 28 mm en hoogte DG = 24 mm.", ans: "336 mm²", opts: ["336 mm²", "672 mm²", "52 mm²", "168 mm²"] },
            { para: "2.4 Oppervlakte ruimtefiguren", q: "Een kubus heeft ribben van 5 cm. Wat is de totale oppervlakte van de buitenkant?", ans: "150 cm²", opts: ["150 cm²", "125 cm²", "25 cm²", "100 cm²"] }
        ],
        3: [
            { para: "2.4 Oppervlakte balk", q: "Een balk is 15 cm lang, 5 cm breed en 4 cm hoog. Bereken de totale oppervlakte.", ans: "310 cm²", opts: ["310 cm²", "300 cm²", "155 cm²", "240 cm²"] }
        ],
        4: [
            { para: "2.7 Ingeschreven cirkel", q: "Wat is het middelpunt van de ingeschreven cirkel van een driehoek?", ans: "Snijpunt van de bissectrices", opts: ["Snijpunt van de bissectrices", "Snijpunt van de middelloodlijnen", "Snijpunt van de hoogtelijnen", "Het midden van de langste zijde"] }
        ]
    },
    h3: {
        1: [
            { para: "Voorkennis Formules", q: "Bij inkomsten hoort: inkomsten (€) = 3 + 4t. Hoeveel verdien je bij t = 3 uur?", ans: "€15", opts: ["€15", "€12", "€21", "€10"] },
            { para: "3.1 Oplossen met grafieken", q: "Wat vind je bij het snijpunt van twee grafieken?", ans: "Het punt waar beide formules dezelfde uitkomst hebben", opts: ["Het punt waar beide formules dezelfde uitkomst hebben", "Altijd het beginpunt (0,0)", "Alleen het hoogste punt", "De steilste helling"] }
        ],
        2: [
            { para: "3.3 De balansmethode", q: "Los op met de balansmethode: 5x + 8 = 33", ans: "x = 5", opts: ["x = 5", "x = 8,2", "x = 4", "x = 25"] },
            { para: "3.3 De balansmethode", q: "Los op: 7x − 4 = 3x + 16", ans: "x = 5", opts: ["x = 5", "x = 3", "x = 2", "x = 4"] }
        ],
        3: [
            { para: "3.4 Vergelijkingen met haakjes", q: "Los op: 3(x + 4) = 27", ans: "x = 5", opts: ["x = 5", "x = 9", "x = 7,67", "x = 13"] }
        ],
        4: [
            { para: "3.6 Formule van een lijn", q: "Een lijn gaat door (0, 5) en (2, 11). Wat is de formule van deze lijn?", ans: "y = 3x + 5", opts: ["y = 3x + 5", "y = 6x + 5", "y = 5x + 3", "y = 3x + 11"] }
        ]
    },
    h4: {
        1: [
            { para: "4.1 Nieuwe prijs", q: "Een trui van €40 krijgt 25% korting. Wat is de nieuwe prijs?", ans: "€30", opts: ["€30", "€10", "€35", "€50"] },
            { para: "4.5 Gemiddelde, mediaan en modus", q: "Wat is de modus van de getallen: 4, 7, 5, 7, 8, 7, 6?", ans: "7", opts: ["7", "6", "6,3", "8"] }
        ],
        2: [
            { para: "4.4 Cirkeldiagram", q: "In een enquête kiest 35% voor fietsen. Hoeveel graden is de sectorhoek?", ans: "126°", opts: ["126°", "35°", "70°", "105°"] }
        ],
        3: [
            { para: "4.2 Toename en afname", q: "Een prijs stijgt van €80 naar €100. Hoeveel procent is de toename?", ans: "25%", opts: ["25%", "20%", "80%", "125%"] }
        ],
        4: [
            { para: "4.1 Oude prijs terugrekenen", q: "Na 20% korting kost een jas €64. Wat was de oorspronkelijke prijs?", ans: "€80", opts: ["€80", "€76,80", "€84", "€72"] }
        ]
    }
};

const LEVEL_DURATIONS_SEC = { 1: 60, 2: 120, 3: 210, 4: 300 };
const LEVEL_NAMES = { 1: "Niveau 1: Basis", 2: "Niveau 2: Gevorderd", 3: "Niveau 3: Expert", 4: "Niveau 4: Meester" };

function formatSecondsMMSS(sec) {
    const s = Math.max(0, Math.floor(sec));
    return `${Math.floor(s / 60)}:${(s % 60) < 10 ? '0' : ''}${s % 60}`;
}

function updatePointsUI() {
    const clamped = Math.min(totalGamePoints, TARGET_POINTS_FOR_SUBWAY);
    const pct = (clamped / TARGET_POINTS_FOR_SUBWAY) * 100;

    const bar = document.getElementById('points-progress-bar');
    const text = document.getElementById('points-progress-text');
    const dashPts = document.getElementById('dash-game-points');
    const navBadge = document.getElementById('nav-points-badge');
    const inlineTotal = document.getElementById('game-earned-total-inline');
    const unlockBtn = document.getElementById('unlock-subway-btn');
    const unlockIcon = document.getElementById('unlock-subway-icon');
    const unlockLabel = document.getElementById('unlock-subway-label');

    if (bar) bar.style.width = `${pct}%`;
    if (text) text.textContent = `${totalGamePoints.toFixed(2)} / 10.00 punten`;
    if (dashPts) dashPts.textContent = totalGamePoints.toFixed(2);
    if (navBadge) navBadge.textContent = `${Math.floor(totalGamePoints)}/10`;
    if (inlineTotal) inlineTotal.textContent = `${totalGamePoints.toFixed(2)} pt`;

    if (unlockBtn && unlockIcon && unlockLabel) {
        if (totalGamePoints >= TARGET_POINTS_FOR_SUBWAY) {
            unlockBtn.disabled = false;
            unlockBtn.className = "w-full md:w-auto px-5 py-3.5 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2.5 transition-all fiowis-btn-primary text-white cursor-pointer";
            unlockIcon.className = "fa-solid fa-play";
            unlockLabel.textContent = "Speel Metro Runner!";
        } else {
            const rem = Math.max(0, TARGET_POINTS_FOR_SUBWAY - totalGamePoints);
            unlockBtn.disabled = true;
            unlockBtn.className = "w-full md:w-auto px-5 py-3.5 rounded-2xl font-display font-bold text-sm flex items-center justify-center gap-2.5 transition-all bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed";
            unlockIcon.className = "fa-solid fa-lock";
            unlockLabel.textContent = `Metro Runner (nog ${rem.toFixed(2)} pt)`;
        }
    }
}

function openChapterSelection() {
    stopQuestionTimer();
    closeAllToolWidgets();
    document.getElementById('game-play-screen').classList.add('hidden');
    document.getElementById('game-start-screen').classList.remove('hidden');
    updateBackButtonUI();
}

function selectGameChapter(chapterKey) {
    selectedGameChapter = CHAPTER_QUESTION_BANK[chapterKey] ? chapterKey : 'h1_havo';
    lastQuestionText = "";
    gameMistakesInSession = 0;
    const titleEl = document.getElementById('active-chapter-title');
    if (titleEl && CHAPTER_META[selectedGameChapter]) {
        titleEl.textContent = CHAPTER_META[selectedGameChapter].title;
    }
    document.getElementById('game-start-screen').classList.add('hidden');
    document.getElementById('game-play-screen').classList.remove('hidden');
    setGameDifficulty(1);
    updateBackButtonUI();
}

function setGameDifficulty(lvl) {
    gameDifficulty = lvl;
    [1, 2, 3, 4].forEach(n => {
        const btn = document.getElementById(`lvl-btn-${n}`);
        if (btn) {
            btn.className = (n === lvl)
                ? "px-2.5 py-1 rounded-lg bg-fiowis-primary text-white font-bold"
                : "px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-gray-300 font-bold";
        }
    });
    const badge = document.getElementById('game-level-badge');
    if (badge) badge.textContent = LEVEL_NAMES[lvl];
    generateNextMathQuestion();
}

function stopQuestionTimer() {
    if (questionTimerInterval) {
        clearInterval(questionTimerInterval);
        questionTimerInterval = null;
    }
}

function getCurrentPotentialPoints() {
    const maxSec = LEVEL_DURATIONS_SEC[gameDifficulty] || 60;
    const elapsedSec = (Date.now() - questionStartTime) / 1000;
    const ratio = Math.min(1, Math.max(0, elapsedSec / maxSec));
    const pts = 2.0 - ratio * 1.75;
    return Math.max(0.25, Number(pts.toFixed(2)));
}

function generateNextMathQuestion() {
    stopQuestionTimer();

    const nextBtnWrap = document.getElementById('game-next-btn-wrapper');
    if (nextBtnWrap) nextBtnWrap.classList.add('hidden');

    const lastEarnedEl = document.getElementById('game-last-earned');
    if (lastEarnedEl && lastEarnedEl.dataset.keep !== 'true') lastEarnedEl.textContent = '';
    if (lastEarnedEl) delete lastEarnedEl.dataset.keep;

    const chapterBank = CHAPTER_QUESTION_BANK[selectedGameChapter] || CHAPTER_QUESTION_BANK.h1_havo;
    const pool = chapterBank[gameDifficulty] || chapterBank[1];

    let candidates = pool.filter(item => item.q !== lastQuestionText);
    if (candidates.length === 0) candidates = pool;
    const picked = candidates[Math.floor(Math.random() * candidates.length)];

    lastQuestionText = picked.q;
    currentGameAnswer = picked.ans;

    document.getElementById('game-paragraaf-tag').textContent = `Paragraaf ${picked.para}`;
    document.getElementById('game-question').textContent = picked.q;

    const optionsContainer = document.getElementById('game-options');
    optionsContainer.innerHTML = '';
    const shuffled = [...picked.opts].sort(() => Math.random() - 0.5);

    shuffled.forEach(val => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.value = String(val);
        btn.className = "py-3.5 px-4 rounded-2xl bg-white/5 hover:bg-fiowis-primary/30 border border-white/10 hover:border-fiowis-primary font-display text-base sm:text-lg font-bold text-white transition-all active:scale-95";
        btn.textContent = val;
        btn.onclick = () => submitMathGameAnswer(val, btn);
        optionsContainer.appendChild(btn);
    });

    questionStartTime = Date.now();
    const maxSec = LEVEL_DURATIONS_SEC[gameDifficulty] || 60;
    document.getElementById('question-duration-label').textContent = `Tijdslimiet niveau ${gameDifficulty}: ${formatSecondsMMSS(maxSec)} (2,00 pt → 0,25 pt)`;

    const updateTimerVisuals = () => {
        const elapsedSec = (Date.now() - questionStartTime) / 1000;
        const pctLeft = Math.max(0, 100 - (elapsedSec / maxSec) * 100);
        const pot = getCurrentPotentialPoints();
        document.getElementById('question-decay-bar').style.width = `${pctLeft}%`;
        document.getElementById('game-potential-points').textContent = pot.toFixed(2);
        document.getElementById('question-elapsed-text').textContent = `${formatSecondsMMSS(Math.min(elapsedSec, maxSec))} / ${formatSecondsMMSS(maxSec)}`;
    };

    updateTimerVisuals();
    questionTimerInterval = setInterval(updateTimerVisuals, 250);
}

function submitMathGameAnswer(chosen, btnEl) {
    const feedbackEl = document.getElementById('game-last-earned');
    const allOptionBtns = document.querySelectorAll('#game-options button');

    allOptionBtns.forEach(b => { b.disabled = true; b.classList.add('cursor-default'); });
    stopQuestionTimer();

    if (String(chosen) === String(currentGameAnswer)) {
        btnEl.classList.remove('bg-white/5', 'border-white/10');
        btnEl.classList.add('bg-emerald-500/30', 'border-emerald-400', 'text-emerald-200');

        const earned = getCurrentPotentialPoints();
        totalGamePoints = Number((totalGamePoints + earned).toFixed(2));
        gameStreak++;
        addXP(10);

        document.getElementById('game-streak').textContent = `${gameStreak} 🔥`;
        feedbackEl.className = "min-h-[1.5rem] text-xs sm:text-sm font-semibold text-emerald-400 mt-2";
        feedbackEl.textContent = `Goed! +${earned.toFixed(2)} punten verdiend!`;
        feedbackEl.dataset.keep = 'true';

        updatePointsUI();

        if (totalGamePoints >= TARGET_POINTS_FOR_SUBWAY) {
            feedbackEl.className = "min-h-[1.5rem] text-xs sm:text-sm font-bold text-amber-300 mt-2";
            feedbackEl.textContent = "🎉 10 punten behaald! Klik rechtsboven op 'Speel Metro Runner!' om te beginnen.";
        } else {
            setTimeout(() => {
                if (gameStreak === 2 && gameDifficulty < 2) setGameDifficulty(2);
                else if (gameStreak === 4 && gameDifficulty < 3) setGameDifficulty(3);
                else if (gameStreak === 6 && gameDifficulty < 4) setGameDifficulty(4);
                else generateNextMathQuestion();
            }, 550);
        }
    } else {
        gameMistakesInSession++;
        let streakMessage = "1e fout in deze sessie: je streak blijft behouden!";

        if (gameMistakesInSession >= 2) {
            gameStreak = Math.max(0, gameStreak - 1);
            streakMessage = `${gameMistakesInSession}e fout in deze sessie: −1 punt van je streak.`;
        }

        document.getElementById('game-streak').textContent = `${gameStreak} 🔥`;
        btnEl.classList.remove('bg-white/5', 'border-white/10');
        btnEl.classList.add('bg-rose-500/30', 'border-rose-500', 'text-rose-200');

        allOptionBtns.forEach(b => {
            if (String(b.dataset.value) === String(currentGameAnswer)) {
                b.classList.remove('bg-white/5', 'border-white/10');
                b.classList.add('bg-emerald-500/30', 'border-emerald-400', 'text-emerald-200');
            }
        });

        updatePointsUI();
        feedbackEl.className = "min-h-[1.5rem] text-xs sm:text-sm font-semibold text-rose-400 mt-2";
        feedbackEl.innerHTML = `Fout! Het juiste antwoord is <strong class="text-emerald-400 underline">${currentGameAnswer}</strong> (${streakMessage})`;
        document.getElementById('game-next-btn-wrapper').classList.remove('hidden');
    }
}

function resetGamePoints() {
    totalGamePoints = 0;
    gameStreak = 0;
    gameMistakesInSession = 0;
    document.getElementById('game-streak').textContent = `0 🔥`;
    const feedbackEl = document.getElementById('game-last-earned');
    if (feedbackEl) { delete feedbackEl.dataset.keep; feedbackEl.textContent = ''; }
    document.getElementById('game-next-btn-wrapper').classList.add('hidden');
    updatePointsUI();
    setGameDifficulty(1);
}

// --- Gedeelde Toolbox (Assenstelsel + Geodriehoek + Passer + Rekenmachine) ---
let pencilSelected = false;
let geoOnBoard = false;
let geoState = { x: 240, y: 200, angleDeg: 0, size: 155 };
let compassOnBoard = false;
let compassState = { cx: 260, cy: 170, radius: 84, angle: 0, isSweeping: false, sweepStartAngle: 0, sweepDelta: 0 };
let tbStrokes = [];
let tbActiveAction = null;
let tbDragOffset = { x: 0, y: 0 };
let tbCurrentDraft = null;
let tbSnapEdge = null;
let tbInitialized = false;
let openWidgets = { assenstelsel: false, rekenmachine: false };

function updateWidgetButtonsUI() {
    document.querySelectorAll('.btn-toggle-assenstelsel').forEach(btn => {
        btn.classList.toggle('ring-2', openWidgets.assenstelsel);
        btn.classList.toggle('ring-fiowis-primary', openWidgets.assenstelsel);
    });
    document.querySelectorAll('.btn-toggle-rekenmachine').forEach(btn => {
        btn.classList.toggle('ring-2', openWidgets.rekenmachine);
        btn.classList.toggle('ring-fiowis-primary', openWidgets.rekenmachine);
    });
}

function syncSharedContainerVisibility() {
    const container = document.getElementById('shared-tools-container');
    const assenEl = document.getElementById('widget-assenstelsel');
    const calcEl = document.getElementById('widget-rekenmachine');
    if (!container || !assenEl || !calcEl) return;

    assenEl.classList.toggle('hidden', !openWidgets.assenstelsel);
    calcEl.classList.toggle('hidden', !openWidgets.rekenmachine);
    container.classList.toggle('hidden', !(openWidgets.assenstelsel || openWidgets.rekenmachine));
    updateWidgetButtonsUI();
}

function toggleToolWidget(widgetName, mountId) {
    const container = document.getElementById('shared-tools-container');
    const mount = document.getElementById(mountId);
    if (!container || !mount) return;

    if (container.parentElement !== mount) {
        mount.appendChild(container);
        openWidgets.assenstelsel = false;
        openWidgets.rekenmachine = false;
    }

    openWidgets[widgetName] = !openWidgets[widgetName];
    syncSharedContainerVisibility();

    if (openWidgets.assenstelsel) {
        if (!tbInitialized) {
            initGameToolboxEvents();
            tbInitialized = true;
        }
        setTimeout(renderGameToolbox, 35);
    }
}

function closeToolWidget(widgetName) {
    openWidgets[widgetName] = false;
    syncSharedContainerVisibility();
}

function closeAllToolWidgets() {
    openWidgets.assenstelsel = false;
    openWidgets.rekenmachine = false;
    syncSharedContainerVisibility();
}

function updateTrayAndHintUI() {
    const pencilBtn = document.getElementById('tray-btn-pencil');
    if (pencilBtn) {
        pencilBtn.className = pencilSelected
            ? "w-full p-2.5 rounded-xl border border-sky-400 bg-sky-500/25 text-left transition-all flex items-center gap-2.5 shadow-lg shadow-sky-500/15"
            : "w-full p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-fiowis-primary/25 text-left transition-all flex items-center gap-2.5";
    }
    const geoStatus = document.getElementById('tray-geo-status');
    if (geoStatus) geoStatus.textContent = geoOnBoard ? "Ligt op het assenstelsel" : "Sleep op het assenstelsel";
    const compStatus = document.getElementById('tray-compass-status');
    if (compStatus) compStatus.textContent = compassOnBoard ? "Staat op het assenstelsel" : "Sleep op het assenstelsel";
    const geoBar = document.getElementById('geo-controls-bar');
    if (geoBar) geoBar.classList.toggle('hidden', !geoOnBoard);
}

function activatePencilTool() {
    pencilSelected = !pencilSelected;
    updateTrayAndHintUI();
    renderGameToolbox();
}

function startDragFromTray(e, toolType) {
    if (e.cancelable) e.preventDefault();
    const canvas = document.getElementById('game-toolbox-canvas');
    if (!canvas) return;

    const onPointerMove = (ev) => {
        const rect = canvas.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        if (x >= 0 && x <= rect.width && y >= 0 && y <= rect.height) {
            if (toolType === 'geo') { geoOnBoard = true; geoState.x = x; geoState.y = y; }
            else if (toolType === 'compass') { compassOnBoard = true; compassState.cx = x; compassState.cy = y; }
            updateTrayAndHintUI();
            renderGameToolbox();
        }
    };

    const onPointerUp = (ev) => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
        const rect = canvas.getBoundingClientRect();
        const x = ev.clientX - rect.left;
        const y = ev.clientY - rect.top;
        const targetX = (x >= 0 && x <= rect.width) ? x : rect.width * 0.5;
        const targetY = (y >= 0 && y <= rect.height) ? y : rect.height * 0.58;

        if (toolType === 'geo') { geoOnBoard = true; geoState.x = targetX; geoState.y = targetY; }
        else if (toolType === 'compass') { compassOnBoard = true; compassState.cx = targetX; compassState.cy = targetY; }
        updateTrayAndHintUI();
        renderGameToolbox();
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
}

function returnToolsToTray() {
    geoOnBoard = false;
    compassOnBoard = false;
    tbSnapEdge = null;
    updateTrayAndHintUI();
    renderGameToolbox();
}

function updateToolboxGeoAngle(deg) {
    geoState.angleDeg = Number(deg) || 0;
    const valEl = document.getElementById('geo-angle-value');
    if (valEl) valEl.textContent = `${geoState.angleDeg}°`;
    renderGameToolbox();
}

function clearToolboxCanvas() {
    tbStrokes = [];
    tbCurrentDraft = null;
    tbSnapEdge = null;
    renderGameToolbox();
}

function isPointInsideGeo(px, py) {
    if (!geoOnBoard) return false;
    const rad = (-geoState.angleDeg * Math.PI) / 180;
    const dx = px - geoState.x;
    const dy = py - geoState.y;
    const lx = dx * Math.cos(rad) - dy * Math.sin(rad);
    const ly = dx * Math.sin(rad) + dy * Math.cos(rad);
    const s = geoState.size;
    return ly <= -14 && ly >= (-s + 14) && Math.abs(lx) <= (s + ly - 14);
}

function getGeoEdgesWorld() {
    const rad = (geoState.angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad), sin = Math.sin(rad), s = geoState.size;
    const toWorld = (lx, ly) => ({ x: geoState.x + lx * cos - ly * sin, y: geoState.y + lx * sin + ly * cos });
    return [
        { id: 'base', a: toWorld(-s, 0), b: toWorld(s, 0) },
        { id: 'left', a: toWorld(-s, 0), b: toWorld(0, -s) },
        { id: 'right', a: toWorld(s, 0), b: toWorld(0, -s) },
        { id: 'perp', a: toWorld(0, 0), b: toWorld(0, -s) }
    ];
}

function projectPointOnSegment(p, a, b) {
    const vx = b.x - a.x, vy = b.y - a.y, lenSq = vx * vx + vy * vy;
    if (lenSq === 0) return { x: a.x, y: a.y, dist: Math.hypot(p.x - a.x, p.y - a.y) };
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * vx + (p.y - a.y) * vy) / lenSq));
    const projX = a.x + t * vx, projY = a.y + t * vy;
    return { x: projX, y: projY, dist: Math.hypot(p.x - projX, p.y - projY) };
}

function snapToGeoEdge(pos, preferredEdge = null, threshold = 24) {
    if (!geoOnBoard) return { pos, edge: null };
    const edges = getGeoEdgesWorld();
    if (preferredEdge) {
        const match = edges.find(e => e.id === preferredEdge.id);
        if (match) {
            const proj = projectPointOnSegment(pos, match.a, match.b);
            return { pos: { x: proj.x, y: proj.y }, edge: match };
        }
    }
    let best = null;
    for (const edge of edges) {
        const proj = projectPointOnSegment(pos, edge.a, edge.b);
        if (proj.dist <= threshold && (!best || proj.dist < best.proj.dist)) best = { edge, proj };
    }
    return best ? { pos: { x: best.proj.x, y: best.proj.y }, edge: best.edge } : { pos, edge: null };
}

function getCompassPencilTip() {
    return {
        x: compassState.cx + Math.cos(compassState.angle) * compassState.radius,
        y: compassState.cy + Math.sin(compassState.angle) * compassState.radius
    };
}

function initGameToolboxEvents() {
    const canvas = document.getElementById('game-toolbox-canvas');
    if (!canvas) return;

    const getPos = (e) => {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        return { x: clientX - rect.left, y: clientY - rect.top };
    };

    const onDown = (e) => {
        const pos = getPos(e);
        tbSnapEdge = null;

        if (compassOnBoard) {
            const tip = getCompassPencilTip();
            if (Math.hypot(pos.x - tip.x, pos.y - tip.y) <= 22) {
                tbActiveAction = 'sweepCompass';
                tbCurrentDraft = { type: 'arc', cx: compassState.cx, cy: compassState.cy, r: compassState.radius, startAngle: compassState.angle, endAngle: compassState.angle, totalSweep: 0 };
                renderGameToolbox();
                return;
            } else if (Math.hypot(pos.x - compassState.cx, pos.y - compassState.cy) <= 20) {
                tbActiveAction = 'dragCompassCenter';
                tbDragOffset = { x: pos.x - compassState.cx, y: pos.y - compassState.cy };
                return;
            }
        }

        if (pencilSelected) {
            const edgeCheck = snapToGeoEdge(pos, null, 24);
            if (edgeCheck.edge) {
                tbActiveAction = 'pencilLineAlongGeo';
                tbSnapEdge = edgeCheck.edge;
                tbCurrentDraft = { type: 'line', x1: edgeCheck.pos.x, y1: edgeCheck.pos.y, x2: edgeCheck.pos.x, y2: edgeCheck.pos.y };
                renderGameToolbox();
                return;
            }
        }

        if (geoOnBoard && isPointInsideGeo(pos.x, pos.y)) {
            tbActiveAction = 'dragGeo';
            tbDragOffset = { x: pos.x - geoState.x, y: pos.y - geoState.y };
            return;
        }

        if (pencilSelected) {
            tbActiveAction = 'pencilDraw';
            tbCurrentDraft = { type: 'pen', points: [pos] };
            renderGameToolbox();
        }
    };

    const onMove = (e) => {
        if (!tbActiveAction) return;
        if (e.cancelable) e.preventDefault();
        const pos = getPos(e);

        if (tbActiveAction === 'dragGeo') {
            geoState.x = pos.x - tbDragOffset.x;
            geoState.y = pos.y - tbDragOffset.y;
        } else if (tbActiveAction === 'dragCompassCenter') {
            compassState.cx = pos.x - tbDragOffset.x;
            compassState.cy = pos.y - tbDragOffset.y;
        } else if (tbActiveAction === 'sweepCompass' && tbCurrentDraft) {
            const dx = pos.x - compassState.cx, dy = pos.y - compassState.cy;
            const newRadius = Math.max(18, Math.min(220, Math.hypot(dx, dy)));
            const newAngle = Math.atan2(dy, dx);
            let diff = newAngle - compassState.angle;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            compassState.radius = newRadius;
            compassState.angle = newAngle;
            tbCurrentDraft.r = newRadius;
            tbCurrentDraft.totalSweep += diff;
            tbCurrentDraft.endAngle = tbCurrentDraft.startAngle + tbCurrentDraft.totalSweep;
        } else if (tbActiveAction === 'pencilLineAlongGeo' && tbCurrentDraft && tbSnapEdge) {
            const snapped = snapToGeoEdge(pos, tbSnapEdge, 999);
            tbCurrentDraft.x2 = snapped.pos.x;
            tbCurrentDraft.y2 = snapped.pos.y;
        } else if (tbActiveAction === 'pencilDraw' && tbCurrentDraft) {
            const snapped = snapToGeoEdge(pos, tbSnapEdge, 16);
            if (!tbSnapEdge && snapped.edge) tbSnapEdge = snapped.edge;
            tbCurrentDraft.points.push(snapped.pos);
        }
        renderGameToolbox();
    };

    const onUp = () => {
        if (tbCurrentDraft) {
            if (tbCurrentDraft.type === 'pen' && tbCurrentDraft.points.length > 1) tbStrokes.push(tbCurrentDraft);
            else if (tbCurrentDraft.type === 'line' && Math.hypot(tbCurrentDraft.x2 - tbCurrentDraft.x1, tbCurrentDraft.y2 - tbCurrentDraft.y1) > 4) tbStrokes.push(tbCurrentDraft);
            else if (tbCurrentDraft.type === 'arc' && Math.abs(tbCurrentDraft.totalSweep) > 0.15) {
                if (Math.abs(tbCurrentDraft.totalSweep) >= Math.PI * 1.72) {
                    tbCurrentDraft.totalSweep = Math.PI * 2;
                    tbCurrentDraft.endAngle = tbCurrentDraft.startAngle + Math.PI * 2;
                }
                tbStrokes.push(tbCurrentDraft);
            }
        }
        tbActiveAction = null;
        tbCurrentDraft = null;
        tbSnapEdge = null;
        renderGameToolbox();
    };

    canvas.addEventListener('mousedown', onDown);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    canvas.addEventListener('touchstart', onDown, { passive: false });
    window.addEventListener('touchmove', onMove, { passive: false });
    window.addEventListener('touchend', onUp);
}

function renderGameToolbox() {
    const canvas = document.getElementById('game-toolbox-canvas');
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.scale(dpr, dpr);

    const w = rect.width, h = rect.height, step = 28;
    const ox = Math.round(w / 2), oy = Math.round(h / 2);

    ctx.fillStyle = '#08080F';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.lineWidth = 1;
    for (let gx = ox % step; gx < w; gx += step) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke(); }
    for (let gy = oy % step; gy < h; gy += step) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke(); }

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, oy); ctx.lineTo(w, oy);
    ctx.moveTo(ox, 0); ctx.lineTo(ox, h);
    ctx.stroke();

    const drawItem = (item) => {
        if (!item) return;
        ctx.lineWidth = 2.4;
        if (item.type === 'pen' && item.points.length > 1) {
            ctx.strokeStyle = '#38bdf8';
            ctx.beginPath();
            ctx.moveTo(item.points[0].x, item.points[0].y);
            for (let i = 1; i < item.points.length; i++) ctx.lineTo(item.points[i].x, item.points[i].y);
            ctx.stroke();
        } else if (item.type === 'line') {
            ctx.strokeStyle = '#38bdf8';
            ctx.beginPath(); ctx.moveTo(item.x1, item.y1); ctx.lineTo(item.x2, item.y2); ctx.stroke();
        } else if (item.type === 'arc') {
            ctx.strokeStyle = '#34d399';
            ctx.beginPath();
            ctx.arc(item.cx, item.cy, item.r, item.startAngle, item.endAngle, item.totalSweep < 0);
            ctx.stroke();
        }
    };

    tbStrokes.forEach(drawItem);
    if (tbCurrentDraft) drawItem(tbCurrentDraft);

    if (geoOnBoard) {
        ctx.save();
        ctx.translate(geoState.x, geoState.y);
        ctx.rotate((geoState.angleDeg * Math.PI) / 180);
        const s = geoState.size;
        ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-s, 0); ctx.lineTo(s, 0); ctx.lineTo(0, -s); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -s); ctx.stroke();
        ctx.restore();
    }

    if (compassOnBoard) {
        const tip = getCompassPencilTip();
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
        ctx.beginPath(); ctx.arc(compassState.cx, compassState.cy, compassState.radius, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(compassState.cx, compassState.cy, 6.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.arc(tip.x, tip.y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    ctx.restore();
}

// Rekenmachine logica
let gameCalcExpr = '';
function updateCalcDisplay(val) { const d = document.getElementById('game-calc-display'); if (d) d.value = val; }
function calcAppend(ch) { if (gameCalcExpr === 'Fout') gameCalcExpr = ''; gameCalcExpr += ch; updateCalcDisplay(gameCalcExpr.replace(/\./g, ',').replace(/\*/g, '×').replace(/\//g, '÷')); }
function calcClear() { gameCalcExpr = ''; const h = document.getElementById('calc-history'); if (h) h.textContent = ''; updateCalcDisplay('0'); }
function calcBackspace() { if (!gameCalcExpr || gameCalcExpr === 'Fout') { calcClear(); return; } gameCalcExpr = gameCalcExpr.slice(0, -1); updateCalcDisplay(gameCalcExpr || '0'); }
function calcSqrt() {
    try {
        const cur = gameCalcExpr ? Function(`return (${gameCalcExpr})`)() : 0;
        if (typeof cur === 'number' && cur >= 0) { gameCalcExpr = String(Number(Math.sqrt(cur).toFixed(6))); updateCalcDisplay(gameCalcExpr.replace('.', ',')); }
        else { gameCalcExpr = 'Fout'; updateCalcDisplay('Fout'); }
    } catch (_) { gameCalcExpr = 'Fout'; updateCalcDisplay('Fout'); }
}
function calcSquare() {
    try {
        const cur = gameCalcExpr ? Function(`return (${gameCalcExpr})`)() : 0;
        if (typeof cur === 'number' && isFinite(cur)) { gameCalcExpr = String(Number((cur * cur).toFixed(6))); updateCalcDisplay(gameCalcExpr.replace('.', ',')); }
    } catch (_) { gameCalcExpr = 'Fout'; updateCalcDisplay('Fout'); }
}
function calcEvaluate() {
    if (!gameCalcExpr) return;
    try {
        if (!/^[0-9+\-*/().\s]+$/.test(gameCalcExpr)) throw new Error('Invalid');
        const res = Function(`return (${gameCalcExpr})`)();
        if (typeof res === 'number' && isFinite(res)) { gameCalcExpr = String(Number(res.toFixed(6))); updateCalcDisplay(gameCalcExpr.replace('.', ',')); }
        else { gameCalcExpr = 'Fout'; updateCalcDisplay('Fout'); }
    } catch (_) { gameCalcExpr = 'Fout'; updateCalcDisplay('Fout'); }
}

// =====================================================================
// 6. FIOWIS METRO RUNNER (SUBWAY SURFERS SPEL + OUTFIT SHOP)
// =====================================================================
let subwayRunning = false, subwayAnimId = null, subwayLastTime = 0;
let subwayPlayerLane = 1, subwayVisualLane = 1, subwayPlayerY = 0, subwayPlayerVy = 0;
let subwayDuckTimer = 0, subwayDistance = 0, subwayCoins = 0, subwaySpeed = 620;
let subwayObstacles = [], subwayCoinItems = [], subwaySpawnTimer = 0, subwayRunCycle = 0;

const MAX_SUBWAY_RESTARTS = 2;
let subwayRestartsRemaining = MAX_SUBWAY_RESTARTS;
let totalCoinWallet = 0;
let equippedSkinId = 'starter';
const unlockedSkins = new Set(['starter']);

const CHARACTER_SKINS = [
    { id: 'starter', name: 'Fiowis Starter', cost: 0, desc: 'Paarse hoodie & rode pet', jacket: '#7c5dfa', trim: '#a594ff', hat: '#ef4444', shoes: '#ffffff', badge: 'Standaard', previewGradient: 'from-indigo-500 to-purple-600' },
    { id: 'blauw_ster', name: 'Turbo Blauw', cost: 15, desc: 'Sportjack + gouden ster', jacket: '#0284c7', trim: '#38bdf8', hat: '#facc15', shoes: '#38bdf8', badge: '★ Ster-look', previewGradient: 'from-sky-500 to-blue-700' },
    { id: 'goud_kampioen', name: 'Gouden Kampioen', cost: 35, desc: 'Gouden outfit + kroon', jacket: '#f59e0b', trim: '#fef08a', hat: '#fbbf24', shoes: '#fde047', crown: true, badge: '👑 Kroon + Goud', previewGradient: 'from-amber-400 to-orange-600' },
    { id: 'neon_legende', name: 'Neon Legende', cost: 65, desc: 'Aura, cape & kroon', jacket: '#d946ef', trim: '#22d3ee', hat: '#22d3ee', shoes: '#f472b6', crown: true, aura: true, cape: true, badge: '✨ Aura + Cape', previewGradient: 'from-fuchsia-500 via-purple-600 to-cyan-500' }
];

function updateWalletAndShopUI() {
    ['subway-total-wallet', 'shop-wallet-display', 'subway-overlay-wallet'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.textContent = totalCoinWallet;
    });
    const restartsEl = document.getElementById('subway-restarts-left');
    if (restartsEl) restartsEl.textContent = `${subwayRestartsRemaining} / ${MAX_SUBWAY_RESTARTS}`;

    const grid = document.getElementById('character-shop-grid');
    if (!grid) return;

    grid.innerHTML = CHARACTER_SKINS.map(skin => {
        const isUnlocked = unlockedSkins.has(skin.id);
        const isEquipped = equippedSkinId === skin.id;
        const canAfford = totalCoinWallet >= skin.cost;
        let btnHtml = '';
        if (isEquipped) btnHtml = `<span class="w-full py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold text-center block">Aangetrokken ✓</span>`;
        else if (isUnlocked) btnHtml = `<button type="button" onclick="selectCharacterSkin('${skin.id}')" class="w-full py-1.5 rounded-xl bg-white/15 hover:bg-fiowis-primary text-white text-[11px] font-bold transition-colors">Aantrekken</button>`;
        else if (canAfford) btnHtml = `<button type="button" onclick="buyCharacterSkin('${skin.id}')" class="w-full py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-black text-[11px] font-extrabold hover:brightness-110 transition-all">Koop (${skin.cost} 🪙)</button>`;
        else btnHtml = `<button type="button" disabled class="w-full py-1.5 rounded-xl bg-white/5 text-gray-500 border border-white/10 text-[11px] font-bold cursor-not-allowed">${skin.cost} 🪙</button>`;

        return `
            <div class="rounded-2xl p-3 bg-white/[0.04] border ${isEquipped ? 'border-emerald-400/60 bg-emerald-500/5' : 'border-white/10'} flex flex-col justify-between gap-2">
                <div class="space-y-1">
                    <div class="flex items-center justify-between gap-1">
                        <span class="w-6 h-6 rounded-lg bg-gradient-to-br ${skin.previewGradient} inline-flex items-center justify-center text-[11px] text-white"><i class="fa-solid fa-person-running"></i></span>
                        <span class="text-[10px] font-semibold text-amber-300/90">${skin.badge}</span>
                    </div>
                    <div class="font-display text-xs font-bold text-white pt-0.5">${skin.name}</div>
                    <p class="text-[10px] text-gray-400 leading-snug">${skin.desc}</p>
                </div>
                ${btnHtml}
            </div>`;
    }).join('');
}

function buyCharacterSkin(skinId) {
    const skin = CHARACTER_SKINS.find(s => s.id === skinId);
    if (!skin || unlockedSkins.has(skin.id) || totalCoinWallet < skin.cost) return;
    totalCoinWallet -= skin.cost;
    unlockedSkins.add(skin.id);
    equippedSkinId = skin.id;
    updateWalletAndShopUI();
    if (!subwayRunning) renderSubwayScene();
}

function selectCharacterSkin(skinId) {
    if (!unlockedSkins.has(skinId)) return;
    equippedSkinId = skinId;
    updateWalletAndShopUI();
    if (!subwayRunning) renderSubwayScene();
}

function openSubwayGame() {
    if (totalGamePoints < TARGET_POINTS_FOR_SUBWAY) return;
    stopQuestionTimer();
    stopSubwayRunner();
    subwayRestartsRemaining = MAX_SUBWAY_RESTARTS;
    updateWalletAndShopUI();
    document.getElementById('math-challenge-wrapper').classList.add('hidden');
    document.getElementById('subway-game-wrapper').classList.remove('hidden');

    subwayPlayerLane = 1; subwayVisualLane = 1; subwayPlayerY = 0; subwayDuckTimer = 0;
    subwayDistance = 0; subwayCoins = 0; subwayObstacles = []; subwayCoinItems = [];
    document.getElementById('subway-coins').textContent = '0';
    document.getElementById('subway-distance').textContent = '0';
    document.getElementById('subway-gameover-overlay').classList.add('hidden');
    document.getElementById('subway-start-overlay').classList.remove('hidden');
    updateBackButtonUI();
    setTimeout(renderSubwayScene, 40);
}

function beginSubwayRun() {
    document.getElementById('subway-start-overlay').classList.add('hidden');
    startSubwayRunner();
}

function retrySubwayRunner() {
    if (subwayRestartsRemaining <= 0) { returnToMathAfterSubway(); return; }
    subwayRestartsRemaining--;
    updateWalletAndShopUI();
    startSubwayRunner();
}

function returnToMathAfterSubway() {
    stopSubwayRunner();
    totalGamePoints = 0;
    updatePointsUI();
    document.getElementById('subway-game-wrapper').classList.add('hidden');
    document.getElementById('math-challenge-wrapper').classList.remove('hidden');
    document.getElementById('game-start-screen').classList.add('hidden');
    document.getElementById('game-play-screen').classList.remove('hidden');
    updateBackButtonUI();

    const feedbackEl = document.getElementById('game-last-earned');
    if (feedbackEl) {
        feedbackEl.className = "min-h-[1.5rem] text-xs sm:text-sm font-semibold text-indigo-300 mt-2";
        feedbackEl.textContent = `Je hebt nu ${totalCoinWallet} munten! Scoor weer 10 punten voor de volgende run.`;
    }
    generateNextMathQuestion();
}

function startSubwayRunner() {
    stopSubwayRunner();
    document.getElementById('subway-start-overlay').classList.add('hidden');
    document.getElementById('subway-gameover-overlay').classList.add('hidden');

    subwayPlayerLane = 1; subwayVisualLane = 1; subwayPlayerY = 0; subwayPlayerVy = 0;
    subwayDuckTimer = 0; subwayDistance = 0; subwayCoins = 0; subwaySpeed = 620;
    subwayObstacles = []; subwayCoinItems = []; subwaySpawnTimer = 0;
    subwayLastTime = performance.now();

    spawnSubwayWave(950);
    spawnSubwayWave(1550);
    updateWalletAndShopUI();
    subwayRunning = true;
    subwayAnimId = requestAnimationFrame(subwayLoop);
}

function stopSubwayRunner() {
    subwayRunning = false;
    if (subwayAnimId) { cancelAnimationFrame(subwayAnimId); subwayAnimId = null; }
}

const MATH_COIN_SYMBOLS = ['x²', '√', 'π', '÷', '×', '+', '−', '=', '∞', '∑', '3²', '√9', '½', '¾', '%', '7', '12', '25', '100'];
const MATH_COIN_COLORS = [
    { fill: '#fbbf24', stroke: '#fef08a', text: '#78350f' },
    { fill: '#38bdf8', stroke: '#bae6fd', text: '#0c4a6e' },
    { fill: '#f472b6', stroke: '#fbcfe8', text: '#831843' },
    { fill: '#34d399', stroke: '#a7f3d0', text: '#064e3b' }
];
const TRAIN_PALETTES = [
    { roof: '#2dd4bf', body: '#0d9488', stripe: '#facc15', window: '#e0f2fe' },
    { roof: '#fb7185', body: '#e11d48', stripe: '#38bdf8', window: '#ffe4e6' },
    { roof: '#60a5fa', body: '#2563eb', stripe: '#f472b6', window: '#dbeafe' }
];

function spawnSubwayWave(zStart = 1750) {
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const count = Math.random() > 0.45 ? 2 : 1;

    for (let i = 0; i < count; i++) {
        const lane = lanes[i];
        const r = Math.random();
        if (r < 0.45) {
            const palette = TRAIN_PALETTES[Math.floor(Math.random() * TRAIN_PALETTES.length)];
            subwayObstacles.push({ lane, z: zStart, length: 340, type: 'train', palette });
        } else if (r < 0.78) {
            subwayObstacles.push({ lane, z: zStart, length: 45, type: 'barrier' });
        } else {
            subwayObstacles.push({ lane, z: zStart, length: 45, type: 'high_barrier' });
        }
    }

    const coinLane = lanes[count] !== undefined ? lanes[count] : lanes[0];
    for (let c = 0; c < 4; c++) {
        const symbol = MATH_COIN_SYMBOLS[Math.floor(Math.random() * MATH_COIN_SYMBOLS.length)];
        const color = MATH_COIN_COLORS[Math.floor(Math.random() * MATH_COIN_COLORS.length)];
        subwayCoinItems.push({ lane: coinLane, z: zStart + c * 95, symbol, color });
    }
}

function subwayMoveLeft() { if (subwayRunning) subwayPlayerLane = Math.max(0, subwayPlayerLane - 1); }
function subwayMoveRight() { if (subwayRunning) subwayPlayerLane = Math.min(2, subwayPlayerLane + 1); }
function subwayJump() { if (subwayRunning && subwayPlayerY === 0) { subwayPlayerVy = 18.5; subwayDuckTimer = 0; } }
function subwayDuck() { if (subwayRunning) { subwayDuckTimer = 36; if (subwayPlayerY > 0) subwayPlayerVy = -14; } }

document.addEventListener('keydown', (e) => {
    if (!subwayRunning) return;
    if (['ArrowLeft', 'a', 'A'].includes(e.key)) { e.preventDefault(); subwayMoveLeft(); }
    else if (['ArrowRight', 'd', 'D'].includes(e.key)) { e.preventDefault(); subwayMoveRight(); }
    else if (['ArrowUp', 'w', 'W', ' '].includes(e.key)) { e.preventDefault(); subwayJump(); }
    else if (['ArrowDown', 's', 'S'].includes(e.key)) { e.preventDefault(); subwayDuck(); }
});

function subwayLoop(timestamp) {
    if (!subwayRunning) return;
    const dt = Math.min(Math.max((timestamp - subwayLastTime) / 1000, 0.001), 0.05);
    subwayLastTime = timestamp;
    updateSubwayState(dt);
    renderSubwayScene();
    if (subwayRunning) subwayAnimId = requestAnimationFrame(subwayLoop);
}

function updateSubwayState(dt) {
    subwaySpeed = Math.min(1150, subwaySpeed + 12 * dt);
    subwayDistance += (subwaySpeed * dt) / 25;
    subwayRunCycle += dt * 15;
    subwayVisualLane += (subwayPlayerLane - subwayVisualLane) * Math.min(1, dt * 16);

    if (subwayPlayerY > 0 || subwayPlayerVy !== 0) {
        subwayPlayerY += subwayPlayerVy * (dt * 60);
        subwayPlayerVy -= 1.05 * (dt * 60);
        if (subwayPlayerY <= 0) { subwayPlayerY = 0; subwayPlayerVy = 0; }
    }
    if (subwayDuckTimer > 0) subwayDuckTimer = Math.max(0, subwayDuckTimer - dt * 60);

    const playerZ = 140;
    for (let i = subwayObstacles.length - 1; i >= 0; i--) {
        const obs = subwayObstacles[i];
        obs.z -= subwaySpeed * dt;
        const inSameLane = Math.abs(subwayVisualLane - obs.lane) < 0.38;
        const zOverlap = obs.z < playerZ + 30 && (obs.z + obs.length) > playerZ - 20;

        if (inSameLane && zOverlap) {
            let hit = false;
            if (obs.type === 'train' && subwayPlayerY < 75) hit = true;
            else if (obs.type === 'barrier' && subwayPlayerY < 32) hit = true;
            else if (obs.type === 'high_barrier' && subwayDuckTimer <= 0 && subwayPlayerY < 65) hit = true;
            if (hit) { triggerSubwayGameOver(); return; }
        }
        if (obs.z + obs.length < -120) subwayObstacles.splice(i, 1);
    }

    for (let i = subwayCoinItems.length - 1; i >= 0; i--) {
        const coin = subwayCoinItems[i];
        coin.z -= subwaySpeed * dt;
        if (Math.abs(subwayVisualLane - coin.lane) < 0.48 && Math.abs(coin.z - playerZ) < 48) {
            subwayCoins++;
            totalCoinWallet++;
            addXP(2);
            updateWalletAndShopUI();
            subwayCoinItems.splice(i, 1);
            continue;
        }
        if (coin.z < -80) subwayCoinItems.splice(i, 1);
    }

    subwaySpawnTimer += subwaySpeed * dt;
    if (subwaySpawnTimer >= 580 && subwayObstacles.length < 18) {
        subwaySpawnTimer = 0;
        spawnSubwayWave(1800);
    }

    document.getElementById('subway-coins').textContent = subwayCoins;
    document.getElementById('subway-distance').textContent = Math.floor(subwayDistance);
}

function triggerSubwayGameOver() {
    stopSubwayRunner();
    updateWalletAndShopUI();
    document.getElementById('subway-final-coins').textContent = `${subwayCoins} munten`;
    document.getElementById('subway-final-dist').textContent = `${Math.floor(subwayDistance)}m`;
    document.getElementById('subway-overlay-wallet').textContent = totalCoinWallet;

    const retryBtn = document.getElementById('subway-retry-btn');
    const retryCountEl = document.getElementById('subway-retry-count');
    const statusMsgEl = document.getElementById('subway-restart-status-msg');

    if (subwayRestartsRemaining > 0) {
        if (retryCountEl) retryCountEl.textContent = subwayRestartsRemaining;
        if (retryBtn) retryBtn.classList.remove('hidden');
        if (statusMsgEl) statusMsgEl.textContent = `Je hebt nog ${subwayRestartsRemaining} herstart-poging(en) over.`;
    } else {
        if (retryBtn) retryBtn.classList.add('hidden');
        if (statusMsgEl) statusMsgEl.textContent = "Je herstart-pogingen zijn op! Maak weer wiskunde-opgaven om opnieuw te kunnen spelen.";
    }
    document.getElementById('subway-gameover-overlay').classList.remove('hidden');
}

function renderSubwayScene() {
    const canvas = document.getElementById('subway-canvas');
    if (!canvas) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);

    const W = rect.width, H = rect.height;
    const horizonY = H * 0.27;
    const vanishX = W * 0.5;
    const roadBottomHalf = W * 0.44;
    const roadTopHalf = W * 0.095;

    const project = (laneFloat, z) => {
        const clampedZ = Math.max(-80, Math.min(2000, z));
        const t = 140 / (clampedZ + 280);
        const y = horizonY + (H - horizonY) * Math.min(1.22, t * 2.02);
        const halfRoadAtY = roadTopHalf + (roadBottomHalf - roadTopHalf) * ((y - horizonY) / (H - horizonY));
        const laneOffset = (laneFloat - 1) * 0.62;
        return { x: vanishX + laneOffset * halfRoadAtY, y, scale: Math.max(0.12, t * 2.02) };
    };

    // Kleurrijke lucht
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.55, '#6d28d9');
    skyGrad.addColorStop(1, '#f43f5e');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY + 4);

    // Gouden zon
    ctx.fillStyle = '#fde047';
    ctx.beginPath(); ctx.arc(vanishX, horizonY - 12, W * 0.06, 0, Math.PI * 2); ctx.fill();

    // Grasbermen & Weg
    ctx.fillStyle = '#065f46';
    ctx.fillRect(0, horizonY, W, H - horizonY);

    const roadGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    roadGrad.addColorStop(0, '#2e294e');
    roadGrad.addColorStop(1, '#181825');
    ctx.fillStyle = roadGrad;
    ctx.beginPath();
    ctx.moveTo(vanishX - roadTopHalf, horizonY);
    ctx.lineTo(vanishX + roadTopHalf, horizonY);
    ctx.lineTo(vanishX + roadBottomHalf, H);
    ctx.lineTo(vanishX - roadBottomHalf, H);
    ctx.closePath();
    ctx.fill();

    // Spoorrails
    [0, 1, 2].forEach(lane => {
        const topP = project(lane, 1800), botP = project(lane, -40);
        const railSpreadBot = roadBottomHalf * 0.14, railSpreadTop = roadTopHalf * 0.14;
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(topP.x - railSpreadTop, topP.y); ctx.lineTo(botP.x - railSpreadBot, botP.y);
        ctx.moveTo(topP.x + railSpreadTop, topP.y); ctx.lineTo(botP.x + railSpreadBot, botP.y);
        ctx.stroke();
    });

    // Munten
    subwayCoinItems.forEach(coin => {
        if (coin.z < -40 || coin.z > 1800) return;
        const p = project(coin.lane, coin.z);
        const r = Math.max(9, 21 * p.scale);
        const col = coin.color || MATH_COIN_COLORS[0];
        ctx.fillStyle = col.fill;
        ctx.beginPath(); ctx.arc(p.x, p.y - r * 1.35, r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = col.stroke; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = col.text;
        ctx.font = `900 ${Math.max(8, Math.round(r * 0.92))}px "Plus Jakarta Sans", sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(coin.symbol || 'x²', p.x, p.y - r * 1.35);
    });

    // Obstakels
    [...subwayObstacles].sort((a, b) => b.z - a.z).forEach(obs => {
        const front = project(obs.lane, obs.z);
        const back = project(obs.lane, obs.z + obs.length);
        const fW = roadBottomHalf * 0.44 * front.scale;

        if (obs.type === 'train') {
            const pal = obs.palette || TRAIN_PALETTES[0];
            const fH = 122 * front.scale;
            const bW = roadBottomHalf * 0.44 * back.scale;
            const bH = 122 * back.scale;

            ctx.fillStyle = pal.roof;
            ctx.beginPath();
            ctx.moveTo(back.x - bW / 2, back.y - bH);
            ctx.lineTo(back.x + bW / 2, back.y - bH);
            ctx.lineTo(front.x + fW / 2, front.y - fH);
            ctx.lineTo(front.x - fW / 2, front.y - fH);
            ctx.closePath(); ctx.fill();

            ctx.fillStyle = pal.body;
            ctx.fillRect(front.x - fW / 2, front.y - fH, fW, fH);
            ctx.fillStyle = pal.window;
            ctx.fillRect(front.x - fW * 0.36, front.y - fH * 0.84, fW * 0.72, fH * 0.36);
        } else if (obs.type === 'barrier') {
            const bH = 38 * front.scale;
            ctx.fillStyle = '#f97316';
            ctx.fillRect(front.x - fW * 0.46, front.y - bH, fW * 0.92, bH * 0.65);
        } else if (obs.type === 'high_barrier') {
            const postH = 98 * front.scale;
            ctx.fillStyle = '#0ea5e9';
            ctx.fillRect(front.x - fW * 0.48, front.y - postH, fW * 0.14, postH);
            ctx.fillRect(front.x + fW * 0.34, front.y - postH, fW * 0.14, postH);
            ctx.fillStyle = '#facc15';
            ctx.fillRect(front.x - fW * 0.48, front.y - postH, fW * 0.96, postH * 0.34);
        }
    });

    // Speler
    const skin = CHARACTER_SKINS.find(s => s.id === equippedSkinId) || CHARACTER_SKINS[0];
    const p = project(subwayVisualLane, 140);
    const jumpOffset = subwayPlayerY * 1.45;
    const isDucking = subwayDuckTimer > 0;
    const charH = (isDucking ? 46 : 86) * p.scale;
    const charW = 36 * p.scale;
    const baseY = p.y - jumpOffset;

    ctx.fillStyle = skin.jacket;
    ctx.fillRect(p.x - charW * 0.38, baseY - charH * 0.72, charW * 0.76, charH * 0.46);
    ctx.fillStyle = '#fcd34d';
    ctx.beginPath(); ctx.arc(p.x, baseY - charH * 0.85, charW * 0.32, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = skin.hat;
    ctx.fillRect(p.x - charW * 0.34, baseY - charH * 0.96, charW * 0.68, charH * 0.11);
}

// =====================================================================
// 7. POMODORO TIMER
// =====================================================================
let pomoSeconds = 25 * 60;
let pomoInterval = null;
let pomoRunning = false;

function updatePomodoroDisplay() {
    const mins = Math.floor(pomoSeconds / 60).toString().padStart(2, '0');
    const secs = (pomoSeconds % 60).toString().padStart(2, '0');
    const disp = document.getElementById('pomodoroDisplay');
    if (disp) disp.textContent = `${mins}:${secs}`;
}

function togglePomodoro() {
    const btn = document.getElementById('pomoStartBtn');
    if (pomoRunning) {
        clearInterval(pomoInterval);
        pomoRunning = false;
        btn.textContent = 'Hervat Timer';
    } else {
        pomoRunning = true;
        btn.textContent = 'Pauzeer Timer';
        pomoInterval = setInterval(() => {
            if (pomoSeconds > 0) {
                pomoSeconds--;
                updatePomodoroDisplay();
            } else {
                clearInterval(pomoInterval);
                pomoRunning = false;
                btn.textContent = 'Start Timer';
                studyStreak++;
                addXP(50);
                updateStreakUI();
                showModal('Pomodoro Voltooid! 🎉', `Geweldig gedaan! Je studiesessie is afgerond (+50 XP). Je studie-streak staat nu op ${studyStreak} dagen!`, 'fa-solid fa-fire');
            }
        }, 1000);
    }
}

function resetPomodoro() {
    clearInterval(pomoInterval);
    pomoRunning = false;
    pomoSeconds = 25 * 60;
    updatePomodoroDisplay();
    const btn = document.getElementById('pomoStartBtn');
    if (btn) btn.textContent = 'Start Timer';
}

// =====================================================================
// 8. EASTER EGG: VERBORGEN KUIKENTJE & BONUSOPGAVEN
// =====================================================================
const CHICK_BONUS_QUESTIONS = [
    {
        id: 'h1-hoeken-driehoek',
        paragraph: '§ 1.2 Hoeken in driehoeken',
        type: 'number',
        unit: '°',
        question: 'In driehoek ABC is ∠A = 42° en ∠B = 73°. Hoe groot is ∠C (in graden)?',
        answer: 65,
        explanation: 'De drie hoeken van een driehoek zijn samen altijd 180°. Dus ∠C = 180° − 42° − 73° = 65°.',
        svg: `<svg viewBox="0 0 260 110" class="w-full max-w-[230px] h-24">
                <polygon points="30,92 225,92 145,20" fill="rgba(124,93,250,0.18)" stroke="#a594ff" stroke-width="2.5"/>
                <text x="52" y="84" font-size="11" font-weight="bold" fill="#38bdf8">42°</text>
                <text x="180" y="84" font-size="11" font-weight="bold" fill="#38bdf8">73°</text>
                <text x="136" y="42" font-size="12" font-weight="bold" fill="#fbbf24">?</text>
              </svg>`
    },
    {
        id: 'h1-vierhoeken',
        paragraph: '§ 1.1 Vlakke figuren',
        type: 'choice',
        question: 'Welke vlakke figuur heeft vier even lange zijden én vier rechte hoeken?',
        options: ['Vierkant', 'Ruit', 'Parallellogram', 'Trapezium'],
        answer: 'Vierkant',
        explanation: 'Een ruit heeft vier gelijke zijden, maar alleen een vierkant heeft daarnaast ook vier rechte hoeken van 90°.',
        svg: `<svg viewBox="0 0 220 100" class="w-full max-w-[200px] h-24">
                <rect x="70" y="15" width="70" height="70" fill="rgba(56,189,248,0.15)" stroke="#38bdf8" stroke-width="2.5"/>
                <text x="105" y="54" text-anchor="middle" font-size="12" font-weight="bold" fill="#e2e8f0">90°</text>
              </svg>`
    },
    {
        id: 'h1-hoeken-vierhoek',
        paragraph: '§ 1.6 Hoeken in vierhoeken',
        type: 'number',
        unit: '°',
        question: 'In vierhoek PQRS zijn drie hoeken bekend: ∠P = 95°, ∠Q = 85° en ∠R = 110°. Bereken ∠S.',
        answer: 70,
        explanation: 'De hoekensom van elke vierhoek is 360°. Dus ∠S = 360° − (95° + 85° + 110°) = 360° − 290° = 70°.',
        svg: `<svg viewBox="0 0 240 100" class="w-full max-w-[210px] h-24">
                <polygon points="40,85 200,85 180,20 65,25" fill="rgba(250,204,21,0.12)" stroke="#facc15" stroke-width="2.5"/>
                <text x="115" y="56" text-anchor="middle" font-size="11" font-weight="bold" fill="#fde047">Som = 360°</text>
              </svg>`
    }
];

let piepCounter = 0;
let secretChampionUnlocked = false;
let currentChickQuestion = null;
let currentChickAttemptCount = 0;
let completedChickQuestionIds = new Set();

function randomizeChickPosition() {
    const btn = document.getElementById('secretChickBtn');
    if (!btn) return;
    const positions = ['-top-4 right-4', '-top-4 left-6', '-bottom-4 right-8'];
    btn.classList.remove('-top-4', 'right-4', 'left-6', '-bottom-4', 'right-8');
    const chosen = positions[Math.floor(Math.random() * positions.length)].split(' ');
    btn.classList.add(...chosen);
}

function triggerSecretChick(event) {
    if (event) event.stopPropagation();
    const overlay = document.getElementById('chickJumpOverlay');
    const sprite = document.getElementById('chickJumpSprite');
    if (overlay && sprite) {
        overlay.classList.remove('hidden');
        sprite.classList.remove('animate-chick-jump');
        void sprite.offsetWidth;
        sprite.classList.add('animate-chick-jump');
        setTimeout(() => {
            overlay.classList.add('hidden');
            openChickBonusModal();
        }, 620);
    } else {
        openChickBonusModal();
    }
}

function handlePiepBadgeClick() {
    if (piepCounter > 0) openChickBonusModal();
    else showModal('Geheime PIEP-teller 🐥', 'Zoek het verstopte kuikentje op het Dashboard! Als je het vindt en een geheime bonusopgave goed oplost, stijgt je PIEP-teller.', 'fa-solid fa-egg');
}

function openChickBonusModal() {
    document.getElementById('chickBonusModal').classList.remove('hidden');
    if (!currentChickQuestion) loadRandomChickQuestion();
}

function closeChickBonusModal() {
    document.getElementById('chickBonusModal').classList.add('hidden');
}

function loadRandomChickQuestion() {
    const pool = CHICK_BONUS_QUESTIONS.filter(q => !currentChickQuestion || q.id !== currentChickQuestion.id);
    currentChickQuestion = pool[Math.floor(Math.random() * pool.length)];
    currentChickAttemptCount = 0;

    document.getElementById('bonusParagraphBadge').textContent = currentChickQuestion.paragraph;
    document.getElementById('bonusIllustrationContainer').innerHTML = currentChickQuestion.svg;
    document.getElementById('bonusQuestionText').textContent = currentChickQuestion.question;
    document.getElementById('bonusFeedbackBox').classList.add('hidden');

    const answerArea = document.getElementById('bonusAnswerArea');
    if (currentChickQuestion.type === 'number') {
        answerArea.innerHTML = `
            <div class="flex items-center space-x-2">
                <input type="number" id="chickBonusNumericInput" placeholder="Typ je antwoord..." onkeydown="if(event.key==='Enter') checkChickBonusAnswer()" class="flex-1 px-4 py-2.5 bg-black/60 border border-white/20 rounded-xl text-sm font-bold text-white focus:outline-none focus:border-fiowis-primary">
                <span class="px-3 py-2.5 bg-white/10 rounded-xl text-sm font-bold text-gray-300">${currentChickQuestion.unit || ''}</span>
            </div>`;
    } else {
        answerArea.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2" id="chickChoiceGrid">
            ${currentChickQuestion.options.map(opt => `
                <button type="button" onclick="selectChickChoice(this, '${opt}')" class="chick-choice-btn text-left px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-fiowis-primary/20 text-xs sm:text-sm font-semibold text-white transition cursor-pointer">
                    ${opt}
                </button>`).join('')}
        </div><input type="hidden" id="chickBonusSelectedChoice" value="">`;
    }
}

function selectChickChoice(btn, val) {
    document.querySelectorAll('.chick-choice-btn').forEach(b => b.classList.remove('border-fiowis-primary', 'bg-fiowis-primary/30'));
    btn.classList.add('border-fiowis-primary', 'bg-fiowis-primary/30');
    document.getElementById('chickBonusSelectedChoice').value = val;
}

function checkChickBonusAnswer() {
    if (!currentChickQuestion) return;
    let userVal = null;
    if (currentChickQuestion.type === 'number') {
        const raw = document.getElementById('chickBonusNumericInput')?.value.trim();
        if (!raw) return;
        userVal = parseFloat(raw.replace(',', '.'));
    } else {
        userVal = document.getElementById('chickBonusSelectedChoice')?.value;
        if (!userVal) return;
    }

    currentChickAttemptCount++;
    const isCorrect = currentChickQuestion.type === 'number'
        ? Math.abs(userVal - currentChickQuestion.answer) < 0.01
        : userVal === currentChickQuestion.answer;

    const fb = document.getElementById('bonusFeedbackBox');
    fb.classList.remove('hidden', 'bg-emerald-500/15', 'border-emerald-500/40', 'bg-rose-500/15', 'border-rose-500/40');

    if (isCorrect) {
        fb.classList.add('bg-emerald-500/15', 'border-emerald-500/40', 'text-emerald-200');
        let msg = `<strong>🎉 Goed gedaan!</strong> ${currentChickQuestion.explanation}`;
        if (currentChickAttemptCount === 1 && !completedChickQuestionIds.has(currentChickQuestion.id)) {
            completedChickQuestionIds.add(currentChickQuestion.id);
            piepCounter++;
            addXP(25);
            document.getElementById('piepCountText').textContent = piepCounter;
            msg += `<br><span class="text-amber-300 font-bold">🐥 +1 PIEP-punt &amp; +25 XP verdiend!</span>`;
            if (!secretChampionUnlocked) {
                secretChampionUnlocked = true;
                document.getElementById('secretChampionRewardBox').classList.remove('hidden');
                const hdrBadge = document.getElementById('secretTitleHeaderBadge');
                hdrBadge.classList.remove('hidden');
                hdrBadge.classList.add('flex');
            }
        }
        fb.innerHTML = msg;
    } else {
        fb.classList.add('bg-rose-500/15', 'border-rose-500/40', 'text-rose-200');
        fb.innerHTML = `<strong>❌ Nog niet helemaal goed.</strong> Probeer het nog eens!`;
    }
}

// =====================================================================
// 9. AI WISKUNDE TUTOR CHATBOT
// =====================================================================
function openTutorModal() {
    document.getElementById('tutor-modal').classList.remove('hidden');
    setTimeout(() => document.getElementById('tutor-input')?.focus(), 80);
}

function closeTutorModal() {
    document.getElementById('tutor-modal').classList.add('hidden');
}

function handleQuickAsk(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('dashboard-quick-input');
    const question = input?.value.trim();
    if (!question) { openTutorModal(); return; }
    input.value = '';
    openTutorModal();
    sendSuggestedQuestion(question);
}

function sendSuggestedQuestion(text) {
    const input = document.getElementById('tutor-input');
    if (input) { input.value = text; handleTutorSubmit(); }
}

function clearTutorChat() {
    const container = document.getElementById('tutor-messages');
    if (container) {
        container.innerHTML = `
            <div class="flex items-start gap-3 max-w-2xl">
                <div class="w-8 h-8 rounded-xl bg-fiowis-primary/20 border border-fiowis-primary/40 flex items-center justify-center text-indigo-300 text-xs shrink-0 mt-1">
                    <i class="fa-solid fa-wand-magic-sparkles"></i>
                </div>
                <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 text-sm text-gray-200 leading-relaxed">
                    Gesprek gewist! Stel gerust een nieuwe wiskundevraag.
                </div>
            </div>`;
    }
}

function handleTutorSubmit(e) {
    if (e) e.preventDefault();
    const input = document.getElementById('tutor-input');
    const container = document.getElementById('tutor-messages');
    const question = input?.value.trim();
    if (!question || !container) return;

    input.value = '';

    // Gebruikersbericht
    const userBubble = document.createElement('div');
    userBubble.className = "flex justify-end";
    userBubble.innerHTML = `<div class="bg-fiowis-primary text-white rounded-2xl rounded-tr-none px-4 py-3 text-sm max-w-xl shadow-lg">${escapeHtml(question)}</div>`;
    container.appendChild(userBubble);

    // AI antwoord
    const replyHtml = generateMathTutorResponse(question);
    const botBubble = document.createElement('div');
    botBubble.className = "flex items-start gap-3 max-w-2xl animate-fade-in";
    botBubble.innerHTML = `
        <div class="w-8 h-8 rounded-xl bg-fiowis-primary/20 border border-fiowis-primary/40 flex items-center justify-center text-indigo-300 text-xs shrink-0 mt-1">
            <i class="fa-solid fa-robot"></i>
        </div>
        <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 text-sm text-gray-200 leading-relaxed space-y-2">
            ${replyHtml}
        </div>`;
    container.appendChild(botBubble);
    container.scrollTop = container.scrollHeight;
}

function escapeHtml(str) {
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function generateMathTutorResponse(q) {
    const low = q.toLowerCase();

    // 1. Lineaire vergelijking ax + b = c herkennen
    const linMatch = low.replace(/\s+/g, '').match(/^([+-]?\d*)x([+-]\d+)=([+-]?\d+)$/);
    if (linMatch) {
        const aStr = linMatch[1];
        const a = (aStr === '' || aStr === '+') ? 1 : (aStr === '-' ? -1 : parseFloat(aStr));
        const b = parseFloat(linMatch[2]);
        const c = parseFloat(linMatch[3]);
        const rhs = c - b;
        const x = rhs / a;
        return `
            <p class="font-bold text-indigo-300">Stapsgewijze oplossing voor ${escapeHtml(q)}:</p>
            <p><strong>Stap 1:</strong> Breng het losse getal (${b >= 0 ? '+' + b : b}) naar de andere kant van het =-teken:<br>
            <code>${a}x = ${c} ${b >= 0 ? '− ' + b : '+ ' + Math.abs(b)} = ${rhs}</code></p>
            <p><strong>Stap 2:</strong> Deel beide kanten door het getal voor de x (${a}):<br>
            <code>x = ${rhs} / ${a} = ${Number(x.toFixed(4))}</code></p>`;
    }

    // 2. Procenten herkennen (bijv. "15% van 80")
    const pctMatch = low.match(/(\d+(?:[.,]\d+)?)\s*%\s*van\s*(\d+(?:[.,]\d+)?)/);
    if (pctMatch) {
        const pct = parseFloat(pctMatch[1].replace(',', '.'));
        const tot = parseFloat(pctMatch[2].replace(',', '.'));
        const ans = (pct / 100) * tot;
        return `
            <p class="font-bold text-indigo-300">Procenten berekenen (${pct}% van ${tot}):</p>
            <p><strong>Stap 1:</strong> Zet het percentage om naar een decimaal getal: <code>${pct} / 100 = ${(pct / 100)}</code></p>
            <p><strong>Stap 2:</strong> Vermenigvuldig met het totaal: <code>${(pct / 100)} × ${tot} = <strong>${Number(ans.toFixed(4))}</strong></code></p>`;
    }

    if (low.includes('pythagoras')) {
        return `
            <p class="font-bold text-indigo-300">De Stelling van Pythagoras:</p>
            <p>In een <strong>rechthoekige driehoek</strong> geldt: <code>a² + b² = c²</code>, waarbij <strong>a</strong> en <strong>b</strong> de rechthoekszijden zijn en <strong>c</strong> de langste (schuine) zijde tegenover de rechte hoek van 90°.</p>
            <p><strong>Voorbeeld:</strong> Als a = 3 en b = 4, dan is c² = 3² + 4² = 9 + 16 = 25 → c = √25 = 5.</p>`;
    }

    if (low.includes('abc') || low.includes('discriminant')) {
        return `
            <p class="font-bold text-indigo-300">De ABC-formule (ax² + bx + c = 0):</p>
            <p><strong>Stap 1:</strong> Bereken de discriminant: <code>D = b² − 4ac</code></p>
            <p><strong>Stap 2:</strong> Is D &gt; 0? Dan zijn er twee oplossingen:<br>
            <code>x₁ = (−b − √D) / 2a</code> en <code>x₂ = (−b + √D) / 2a</code></p>`;
    }

    return `
        <p class="font-bold text-indigo-300">Handige aanpak voor jouw vraag:</p>
        <p>1. Schrijf eerst overzichtelijk op <strong>wat er gegeven is</strong> en <strong>wat er gevraagd wordt</strong>.</p>
        <p>2. Kies de juiste formule of rekenregel (kijk eventueel ook bij <em>3D &amp; Formules</em> of gebruik de <em>Wiskunde Tools</em>).</p>
        <p>3. Typ gerust een concrete vergelijking (zoals <code>3x - 7 = 14</code>) of procentensom (zoals <code>20% van 150</code>), dan reken ik hem direct stap voor stap met je uit!</p>`;
}

// =====================================================================
// 10. INITIALISATIE BIJ OPSTARTEN
// =====================================================================
window.addEventListener('resize', () => {
    if (currentView === 'tools' && currentToolTab === 'graph') drawGraph();
    if (currentView === 'tools' && currentToolTab === 'passer') resizeCompassCanvas();
    if (currentView === '3d' && threeInitialized) resize3DScene();
    if (openWidgets.assenstelsel) renderGameToolbox();
});

document.addEventListener('DOMContentLoaded', () => {
    setPracticeCategory('algebra');
    solveABC();
    solvePythagoras();
    updatePointsUI();
    updateWalletAndShopUI();
    updateStreakUI();
    updatePomodoroDisplay();
    setupCompassEvents();
    updateCompassCalculations();
    randomizeChickPosition();
});