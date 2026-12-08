// Globale foutafhandeling zodat de app stabiel blijft
window.addEventListener('error', (e) => {
    console.warn('Afgevangen melding:', e.message);
});

// =====================================================================
// 1. LANDINGSPAGINA & HOOFDNAVIGATIE
// =====================================================================
let currentView = 'dashboard';
let userXP = 120;
let studyStreak = 2;
let totalGamePoints = 0.0;
let subwayBestCoins = 0;
const TARGET_POINTS_FOR_SUBWAY = 10.0;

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

function navigateTo(viewName) {
    try {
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
    if (subwayCoins > subwayBestCoins) subwayBestCoins = subwayCoins;
    updateWalletAndShopUI();
    document.getElementById('subway-final-coins').textContent = `${subwayCoins} munten`;
    document.getElementById('subway-final-dist').textContent = `${Math.floor(subwayDistance)}m`;

    const retryBtn = document.getElementById('subway-retry-btn');
    const statusMsg = document.getElementById('subway-restart-status-msg');
    const retryCountEl = document.getElementById('subway-retry-count');

    if (subwayRestartsRemaining > 0) {
        retryBtn.classList.remove('hidden');
        retryCountEl.textContent = subwayRestartsRemaining;
        statusMsg.textContent = `Je mag nog ${subwayRestartsRemaining} keer opnieuw starten voordat je weer opdrachten maakt.`;
    } else {
        retryBtn.classList.add('hidden');
        statusMsg.textContent = "Je herstart-pogingen zijn op! Ga door met opdrachten om opnieuw 10 punten te behalen.";
    }
    document.getElementById('subway-gameover-overlay').classList.remove('hidden');
}

function renderSubwayScene() {
    const canvas = document.getElementById('subway-canvas');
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

    const w = rect.width, h = rect.height, horizonY = h * 0.36, vanishX = w * 0.5, focal = 280;

    function project(laneOffset, z, yHeight = 0) {
        const safeZ = Math.max(20, z);
        const scale = focal / (safeZ + focal);
        const x = vanishX + (laneOffset * (w * 0.25)) * scale;
        const groundY = horizonY + (h - horizonY) * scale;
        return { x, y: groundY - yHeight * scale, scale };
    }

    // Lucht
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, '#1e1b4b');
    skyGrad.addColorStop(0.5, '#7e22ce');
    skyGrad.addColorStop(1, '#fb923c');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, horizonY + 4);

    // Baanvloer
    const trackGrad = ctx.createLinearGradient(0, horizonY, 0, h);
    trackGrad.addColorStop(0, '#1e1b4b');
    trackGrad.addColorStop(1, '#090910');
    ctx.fillStyle = trackGrad;
    ctx.fillRect(0, horizonY, w, h - horizonY);

    // 3 Sporen
    [-1, 0, 1].forEach(laneOffset => {
        const farLeft = project(laneOffset - 0.38, 1800, 0);
        const farRight = project(laneOffset + 0.38, 1800, 0);
        const nearLeft = project(laneOffset - 0.38, 20, 0);
        const nearRight = project(laneOffset + 0.38, 20, 0);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
        ctx.beginPath();
        ctx.moveTo(farLeft.x, farLeft.y);
        ctx.lineTo(farRight.x, farRight.y);
        ctx.lineTo(nearRight.x, nearRight.y);
        ctx.lineTo(nearLeft.x, nearLeft.y);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = 'rgba(167, 139, 250, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(farLeft.x, farLeft.y); ctx.lineTo(nearLeft.x, nearLeft.y);
        ctx.moveTo(farRight.x, farRight.y); ctx.lineTo(nearRight.x, nearRight.y);
        ctx.stroke();
    });

    // Obstakels tekenen (van ver naar dichtbij)
    const sortedObs = [...subwayObstacles].sort((a, b) => b.z - a.z);
    sortedObs.forEach(obs => {
        const laneOffset = obs.lane - 1;
        const pFront = project(laneOffset, obs.z, 0);
        const pTop = project(laneOffset, obs.z, obs.type === 'train' ? 95 : obs.type === 'high_barrier' ? 90 : 42);
        const boxW = (w * 0.21) * pFront.scale;
        const boxH = pFront.y - pTop.y;

        if (obs.type === 'train') {
            ctx.fillStyle = obs.palette.body;
            ctx.fillRect(pFront.x - boxW / 2, pTop.y, boxW, boxH);
            ctx.fillStyle = obs.palette.roof;
            ctx.fillRect(pFront.x - boxW / 2, pTop.y, boxW, boxH * 0.16);
            ctx.fillStyle = obs.palette.window;
            ctx.fillRect(pFront.x - boxW * 0.36, pTop.y + boxH * 0.24, boxW * 0.72, boxH * 0.32);
            ctx.fillStyle = obs.palette.stripe;
            ctx.fillRect(pFront.x - boxW / 2, pTop.y + boxH * 0.68, boxW, boxH * 0.12);
        } else if (obs.type === 'barrier') {
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(pFront.x - boxW / 2, pTop.y, boxW, boxH);
            ctx.fillStyle = '#fef08a';
            ctx.fillRect(pFront.x - boxW / 2, pTop.y + boxH * 0.25, boxW, boxH * 0.25);
        } else {
            // Hoge balk waar je onderdoor moet bukken
            const barBottom = project(laneOffset, obs.z, 46);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(pFront.x - boxW / 2, pTop.y, boxW, barBottom.y - pTop.y);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(pFront.x - boxW / 2, pTop.y, boxW * 0.1, pFront.y - pTop.y);
            ctx.fillRect(pFront.x + boxW * 0.4, pTop.y, boxW * 0.1, pFront.y - pTop.y);
        }
    });

    // Munten tekenen
    subwayCoinItems.forEach(coin => {
        const p = project(coin.lane - 1, coin.z, 34);
        const r = Math.max(8, 22 * p.scale);
        ctx.fillStyle = coin.color.fill;
        ctx.strokeStyle = coin.color.stroke;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = coin.color.text;
        ctx.font = `bold ${Math.max(8, Math.round(r * 0.85))}px Inter, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(coin.symbol, p.x, p.y);
    });

    // Speler (Poppetje met geselecteerde outfit)
    const activeSkin = CHARACTER_SKINS.find(s => s.id === equippedSkinId) || CHARACTER_SKINS[0];
    const playerBase = project(subwayVisualLane - 1, 140, subwayPlayerY);
    const pScale = playerBase.scale;
    const isDucking = subwayDuckTimer > 0;
    const bodyH = (isDucking ? 36 : 68) * pScale;
    const bodyW = 34 * pScale;

    if (activeSkin.aura) {
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.beginPath();
        ctx.arc(playerBase.x, playerBase.y - bodyH / 2, bodyW * 1.15, 0, Math.PI * 2);
        ctx.fill();
    }

    // Lichaam
    ctx.fillStyle = activeSkin.jacket;
    ctx.fillRect(playerBase.x - bodyW / 2, playerBase.y - bodyH, bodyW, bodyH * 0.65);

    // Hoofd + Pet/Kroon
    const headR = 13 * pScale;
    const headY = playerBase.y - bodyH - headR * 0.6;
    ctx.fillStyle = '#fde68a';
    ctx.beginPath();
    ctx.arc(playerBase.x, headY, headR, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = activeSkin.hat;
    ctx.fillRect(playerBase.x - headR, headY - headR * 1.1, headR * 2, headR * 0.55);

    if (activeSkin.crown) {
        ctx.fillStyle = '#facc15';
        ctx.beginPath();
        ctx.moveTo(playerBase.x - headR * 0.8, headY - headR * 1.1);
        ctx.lineTo(playerBase.x - headR * 0.4, headY - headR * 1.7);
        ctx.lineTo(playerBase.x, headY - headR * 1.25);
        ctx.lineTo(playerBase.x + headR * 0.4, headY - headR * 1.7);
        ctx.lineTo(playerBase.x + headR * 0.8, headY - headR * 1.1);
        ctx.closePath();
        ctx.fill();
    }

    ctx.restore();
}

// =====================================================================
// 7. POMODORO FOCUS TIMER
// =====================================================================
let pomoSecondsLeft = 25 * 60;
let pomoTimerInterval = null;
let pomoIsRunning = false;

function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function togglePomodoro() {
    const btn = document.getElementById('pomoStartBtn');
    if (pomoIsRunning) {
        clearInterval(pomoTimerInterval);
        pomoIsRunning = false;
        btn.textContent = 'Hervat Timer';
    } else {
        pomoIsRunning = true;
        btn.textContent = 'Pauzeer Timer';
        pomoTimerInterval = setInterval(() => {
            if (pomoSecondsLeft > 0) {
                pomoSecondsLeft--;
                document.getElementById('pomodoroDisplay').textContent = formatTime(pomoSecondsLeft);
            } else {
                clearInterval(pomoTimerInterval);
                pomoIsRunning = false;
                btn.textContent = 'Start Timer';
                studyStreak++;
                addXP(50);
                updateStreakUI();
                showModal('Focus-sessie voltooid! 🎉', `Geweldig gedaan! Je studie-streak staat nu op ${studyStreak} dagen (+50 XP).`, 'fa-solid fa-fire');
            }
        }, 1000);
    }
}

function resetPomodoro() {
    clearInterval(pomoTimerInterval);
    pomoIsRunning = false;
    pomoSecondsLeft = 25 * 60;
    document.getElementById('pomodoroDisplay').textContent = formatTime(pomoSecondsLeft);
    document.getElementById('pomoStartBtn').textContent = 'Start Timer';
}

// =====================================================================
// 8. AI WISKUNDE TUTOR CHAT
// =====================================================================
function openTutorModal() {
    document.getElementById('tutor-modal').classList.remove('hidden');
    setTimeout(() => document.getElementById('tutor-input')?.focus(), 80);
}

function closeTutorModal() {
    document.getElementById('tutor-modal').classList.add('hidden');
}

function clearTutorChat() {
    const box = document.getElementById('tutor-messages');
    if (!box) return;
    box.innerHTML = `
        <div class="flex items-start gap-3 max-w-2xl">
            <div class="w-8 h-8 rounded-xl bg-fiowis-primary/20 border border-fiowis-primary/40 flex items-center justify-center text-indigo-300 text-xs shrink-0 mt-1">
                <i class="fa-solid fa-wand-magic-sparkles"></i>
            </div>
            <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 text-sm text-gray-200 leading-relaxed">
                Gesprek gewist! Stel gerust een nieuwe wiskunde- of rekenvraag.
            </div>
        </div>`;
}

function handleQuickAsk(e) {
    e.preventDefault();
    const input = document.getElementById('dashboard-quick-input');
    const q = (input?.value || '').trim();
    if (!q) { openTutorModal(); return; }
    input.value = '';
    openTutorModal();
    sendSuggestedQuestion(q);
}

function sendSuggestedQuestion(text) {
    appendChatBubble('user', text);
    setTimeout(() => {
        const reply = generateSmartMathTutorReply(text);
        appendChatBubble('ai', reply);
    }, 280);
}

function handleTutorSubmit(e) {
    e.preventDefault();
    const input = document.getElementById('tutor-input');
    const text = (input?.value || '').trim();
    if (!text) return;
    input.value = '';
    sendSuggestedQuestion(text);
}

function appendChatBubble(sender, htmlText) {
    const box = document.getElementById('tutor-messages');
    if (!box) return;

    const wrap = document.createElement('div');
    if (sender === 'user') {
        wrap.className = "flex justify-end";
        wrap.innerHTML = `<div class="bg-fiowis-primary text-white rounded-2xl rounded-tr-none px-4 py-3 text-sm max-w-xl shadow-lg">${htmlText}</div>`;
    } else {
        wrap.className = "flex items-start gap-3 max-w-2xl";
        wrap.innerHTML = `
            <div class="w-8 h-8 rounded-xl bg-fiowis-primary/20 border border-fiowis-primary/40 flex items-center justify-center text-indigo-300 text-xs shrink-0 mt-1">
                <i class="fa-solid fa-robot"></i>
            </div>
            <div class="bg-white/5 border border-white/10 rounded-2xl rounded-tl-none p-4 text-sm text-gray-200 leading-relaxed space-y-2">${htmlText}</div>`;
    }
    box.appendChild(wrap);
    box.scrollTop = box.scrollHeight;
}

// Hulpfuncties voor de Fiowis Wiskunde Tutor
function tutorFmt(num) {
    if (!isFinite(num)) return String(num);
    if (Math.abs(num) < 1e-12) return "0";
    const rounded = Number(num.toFixed(6));
    return String(rounded).replace('.', ',');
}

function tutorGcd(a, b) {
    a = Math.abs(Math.round(a));
    b = Math.abs(Math.round(b));
    while (b !== 0) { const t = b; b = a % b; a = t; }
    return a || 1;
}

function tutorSimplifyFrac(num, den) {
    if (den === 0) return "ongedefinieerd (delen door 0 kan niet)";
    if (num === 0) return "0";
    const sign = (num < 0) !== (den < 0) ? -1 : 1;
    const g = tutorGcd(num, den);
    const n = (Math.abs(num) / g) * sign;
    const d = Math.abs(den) / g;
    return d === 1 ? `${n}` : `${n}/${d}`;
}

function normalizeDutchMathToSymbols(text) {
    return String(text)
        .toLowerCase()
        .replace(/,/g, '.')
        .replace(/×/g, '*')
        .replace(/·/g, '*')
        .replace(/÷/g, '/')
        .replace(/−/g, '-')
        .replace(/²/g, '^2')
        .replace(/³/g, '^3')
        .replace(/⁴/g, '^4')
        .replace(/⁵/g, '^5')
        .replace(/\bgedeeld\s+door\b/g, '/')
        .replace(/\bdelen\s+door\b/g, '/')
        .replace(/\bkeer\b/g, '*')
        .replace(/\bmaal\b/g, '*')
        .replace(/\bplus\b/g, '+')
        .replace(/\bmin\b/g, '-')
        .replace(/\btot\s+de\s+macht\b/g, '^')
        .replace(/\btot\s+de\b/g, '^')
        .replace(/\bin\s+het\s+kwadraat\b/g, '^2')
        .replace(/\bkwadraat\s+(?:van|uit)\s+(-?\d+(?:\.\d+)?)/g, '($1)^2')
        .replace(/\bderdemachtswortel\s+(?:van|uit)\s+(-?\d+(?:\.\d+)?)/g, 'cbrt($1)')
        .replace(/\bwortel\s+(?:van|uit)\s+(-?\d+(?:\.\d+)?)/g, 'sqrt($1)');
}

function tutorEvalSafe(expr) {
    try {
        let s = normalizeDutchMathToSymbols(expr)
            .replace(/π/g, 'Math.PI')
            .replace(/\bpi\b/g, 'Math.PI')
            .replace(/√\s*\(([^)]+)\)/g, 'Math.sqrt($1)')
            .replace(/√\s*(\d+(?:\.\d+)?)/g, 'Math.sqrt($1)')
            .replace(/\^/g, '**')
            .replace(/(\d+(?:\.\d+)?)\s*\(/g, '$1*(')
            .replace(/\)\s*(\d+(?:\.\d+)?)/g, ')*$1')
            .replace(/\)\s*\(/g, ')*(')
            .replace(/\bsin\s*\(([^)]+)\)/g, 'Math.sin(($1)*Math.PI/180)')
            .replace(/\bcos\s*\(([^)]+)\)/g, 'Math.cos(($1)*Math.PI/180)')
            .replace(/\btan\s*\(([^)]+)\)/g, 'Math.tan(($1)*Math.PI/180)')
            .replace(/\b(sqrt|cbrt|abs|log|ln)\b/g, (m) => m === 'ln' ? 'Math.log' : `Math.${m}`);

        if (!/^[0-9+\-*/().\sMathPIsqrtcbrtabslog]+$/.test(s)) return null;
        const val = Function(`"use strict"; return (${s});`)();
        return (typeof val === 'number' && isFinite(val)) ? val : null;
    } catch (_) {
        return null;
    }
}

function isMathematicalQuestion(text) {
    const q = text.toLowerCase().trim();
    if (!q) return false;

    const mathKeywords = [
        'wiskunde', 'rekenen', 'rekensom', 'som', 'sommen', 'bereken', 'reken uit',
        'los op', 'oplossen', 'herleid', 'herleiden', 'vereenvoudig', 'ontbind', 'factoriseer',
        'vergelijking', 'formule', 'formules', 'balansmethode', 'stelling', 'stellingen',
        'abc-formule', 'abc formule', 'discriminant', 'kwadratisch', 'kwadraat', 'wortel',
        'macht', 'machten', 'tot de macht', 'exponent', 'logaritme', 'wetenschappelijke notatie',
        'breuk', 'breuken', 'teller', 'noemer', 'procent', 'percentage', 'korting',
        'toename', 'afname', 'btw', 'groeifactor', 'verhouding', 'verhoudingstabel',
        'pythagoras', 'thales', 'driehoek', 'vierhoek', 'vierkant', 'rechthoek', 'parallellogram',
        'ruit', 'trapezium', 'cirkel', 'straal', 'diameter', 'omtrek', 'oppervlakte',
        'inhoud', 'volume', 'kubus', 'balk', 'cilinder', 'bol', 'kegel', 'piramide',
        'prisma', 'hoek', 'hoeken', 'hoekensom', 'graden', 'bissectrice', 'middelloodlijn',
        'hoogtelijn', 'symmetrie', 'symmetrieas', 'coördinaat', 'coördinaten', 'assenstelsel',
        'grafiek', 'parabool', 'hyperbool', 'lineair', 'hellingsgetal', 'richtingscoëfficiënt',
        'snijpunt', 'nulpunt', 'top', 'asymptoot', 'sinus', 'cosinus', 'tangens',
        'sin', 'cos', 'tan', 'goniometrie', 'soscastoa', 'radialen', 'sinusregel', 'cosinusregel',
        'statistiek', 'gemiddelde', 'mediaan', 'modus', 'spreidingsbreedte', 'kwartiel',
        'boxplot', 'cirkeldiagram', 'sectorhoek', 'frequentie', 'kans', 'kansrekening',
        'combinatie', 'permutatie', 'faculteit', 'afgeleide', 'differentiëren', 'integraal',
        'integreren', 'primitieve', 'limiet', 'vector', 'matrix', 'priemgetal', 'priemgetallen',
        'ggd', 'kgv', 'deelbaar', 'rest', 'verschil', 'product', 'quotiënt',
        'optellen', 'aftrekken', 'vermenigvuldigen', 'delen', 'gedeeld door', 'keer', 'maal',
        'plus', 'min', 'snelheid', 'afstand', 'tijd', 'x', 'y', 'f(x)', 'g(x)',
        'π', 'pi', '√', '²', '³', '∠', '△', '∫', '∑', '∞', '±', '≈', '≠', '≤', '≥',
        'cm²', 'cm³', 'm²', 'm³', 'hectare', 'ha', 'km/u', 'm/s', 'liter'
    ];

    for (const kw of mathKeywords) {
        if (kw.length <= 3 && /^[a-z]+$/.test(kw)) {
            const re = new RegExp(`\\b${kw}\\b`, 'i');
            if (re.test(q)) return true;
        } else if (q.includes(kw)) {
            return true;
        }
    }

    if (/\d\s*[+\-*/×÷^=<>%:]\s*\d/.test(q)) return true;
    if (/\d+\s*[a-z]\b/.test(q)) return true;
    if (/[a-z]\s*\^\s*\d+/.test(q)) return true;

    return false;
}

function generateSmartMathTutorReply(question) {
    const NON_MATH_REPLY = "Sorry hier kan ik je niet bij helpen. Kon gerust terug als je een wiskunde vraag hebt! Ik sta klaar om te helpen!";

    if (!isMathematicalQuestion(question)) {
        return NON_MATH_REPLY;
    }

    const raw = question.trim();
    const q = raw.toLowerCase();
    const norm = normalizeDutchMathToSymbols(q);

    // -----------------------------------------------------------------
    // 1. MACHTSREKENVRAGEN MET LETTERS (bijv. x^2 * x^4 of (a^5)^3)
    // -----------------------------------------------------------------
    const powerMulMatch = norm.replace(/\s+/g, '').match(/^([a-z])\^(-?\d+)\*\1\^(-?\d+)$/);
    if (powerMulMatch) {
        const v = powerMulMatch[1];
        const p1 = parseInt(powerMulMatch[2], 10);
        const p2 = parseInt(powerMulMatch[3], 10);
        return `
            <p>Bij <strong>machten vermenigvuldigen</strong> met hetzelfde grondtal tel je de exponenten bij elkaar op:</p>
            <p><strong>Regel:</strong> <code>aᵖ · aᵠ = aᵖ⁺ᵠ</code></p>
            <p><strong>Uitwerking:</strong> <code>${v}^${p1} · ${v}^${p2} = ${v}^(${p1} + ${p2}) = <strong>${v}^${p1 + p2}</strong></code></p>`;
    }

    const powerDivMatch = norm.replace(/\s+/g, '').match(/^([a-z])\^(-?\d+)\/\1\^(-?\d+)$/);
    if (powerDivMatch) {
        const v = powerDivMatch[1];
        const p1 = parseInt(powerDivMatch[2], 10);
        const p2 = parseInt(powerDivMatch[3], 10);
        return `
            <p>Bij <strong>machten delen</strong> met hetzelfde grondtal trek je de exponenten van elkaar af:</p>
            <p><strong>Regel:</strong> <code>aᵖ / aᵠ = aᵖ⁻ᵠ</code></p>
            <p><strong>Uitwerking:</strong> <code>${v}^${p1} / ${v}^${p2} = ${v}^(${p1} − ${p2}) = <strong>${v}^${p1 - p2}</strong></code></p>`;
    }

    const powerOfPowerMatch = norm.replace(/\s+/g, '').match(/^\(([a-z])\^(-?\d+)\)\^(-?\d+)$/);
    if (powerOfPowerMatch) {
        const v = powerOfPowerMatch[1];
        const p1 = parseInt(powerOfPowerMatch[2], 10);
        const p2 = parseInt(powerOfPowerMatch[3], 10);
        return `
            <p>Bij een <strong>macht van een macht</strong> vermenigvuldig je de exponenten met elkaar:</p>
            <p><strong>Regel:</strong> <code>(aᵖ)ᵠ = aᵖ·ᵠ</code></p>
            <p><strong>Uitwerking:</strong> <code>(${v}^${p1})^${p2} = ${v}^(${p1} · ${p2}) = <strong>${v}^${p1 * p2}</strong></code></p>`;
    }

    // -----------------------------------------------------------------
    // 2. MACHTEN MET GETALLEN UITGELEGD (bijv. 5 tot de macht 3 / 2^6)
    // -----------------------------------------------------------------
    const numPowerMatch = norm.match(/(?:wat\s*is\s*|bereken\s*)?(-?\d+(?:\.\d+)?)\s*\^\s*(-?\d+(?:\.\d+)?)/);
    if (numPowerMatch && !norm.includes('=') && !/[a-z]/.test(norm.replace(/wat|is|bereken|tot|de|macht|het|kwadraat|van|uit|hoeveel|reken/g, ''))) {
        const base = parseFloat(numPowerMatch[1]);
        const exp = parseFloat(numPowerMatch[2]);
        const res = Math.pow(base, exp);
        if (isFinite(res)) {
            let stepsText = '';
            if (Number.isInteger(exp) && exp >= 2 && exp <= 8) {
                const chain = Array(exp).fill(tutorFmt(base)).join(' × ');
                stepsText = `<p><strong>Betekenis:</strong> <code>${tutorFmt(base)}^${exp} = ${chain}</code></p>`;
            } else if (exp === 0) {
                stepsText = `<p><strong>Rekenregel:</strong> Elk getal (behalve 0) tot de macht 0 is altijd <code>1</code>.</p>`;
            } else if (exp < 0) {
                stepsText = `<p><strong>Rekenregel:</strong> Een negatieve exponent betekent delen: <code>${tutorFmt(base)}^(${exp}) = 1 / ${tutorFmt(base)}^${Math.abs(exp)}</code></p>`;
            }
            return `
                <p>Berekening van de macht <strong>${tutorFmt(base)} tot de macht ${tutorFmt(exp)}</strong>:</p>
                ${stepsText}
                <p><strong>Antwoord:</strong> <code><strong>${tutorFmt(res)}</strong></code></p>`;
        }
    }

    // -----------------------------------------------------------------
    // 3. KWADRATISCHE VERGELIJKING: ax^2 + bx + c = 0 (of = d)
    // -----------------------------------------------------------------
    const quadMatch = norm.replace(/\s+/g, '').match(/^([+-]?\d*\.?\d*)x\^2([+-]\d+\.?\d*)x([+-]\d+\.?\d*)=([+-]?\d+\.?\d*)$/);
    if (quadMatch) {
        const aStr = quadMatch[1];
        const a = (aStr === '' || aStr === '+') ? 1 : (aStr === '-' ? -1 : parseFloat(aStr));
        const b = parseFloat(quadMatch[2]);
        const cOrig = parseFloat(quadMatch[3]);
        const rhs = parseFloat(quadMatch[4]);
        const c = cOrig - rhs;

        if (a !== 0) {
            const D = b * b - 4 * a * c;
            let html = `<p>Laten we de kwadratische vergelijking oplossen met de <strong>abc-formule</strong>:</p>`;
            if (rhs !== 0) {
                html += `<p><strong>Stap 1 (herleiden op 0):</strong> Haal ${tutorFmt(rhs)} naar links:<br><code>${tutorFmt(a)}x² ${b >= 0 ? '+ ' + tutorFmt(b) : '− ' + tutorFmt(Math.abs(b))}x ${c >= 0 ? '+ ' + tutorFmt(c) : '− ' + tutorFmt(Math.abs(c))} = 0</code></p>`;
            }
            html += `<p><strong>Gegevens:</strong> <code>a = ${tutorFmt(a)}</code>, <code>b = ${tutorFmt(b)}</code>, <code>c = ${tutorFmt(c)}</code></p>`;
            html += `<p><strong>Discriminant (D = b² − 4ac):</strong><br><code>D = (${tutorFmt(b)})² − 4 · ${tutorFmt(a)} · ${tutorFmt(c)} = <strong>${tutorFmt(D)}</strong></code></p>`;

            if (D < 0) {
                html += `<p>Omdat <strong>D &lt; 0</strong> heeft deze vergelijking <strong>geen oplossingen</strong>.</p>`;
            } else if (D === 0) {
                const x = -b / (2 * a);
                html += `<p>Omdat <strong>D = 0</strong> is er <strong>1 oplossing</strong>:<br><code>x = −b / (2a) = ${tutorFmt(-b)} / ${tutorFmt(2 * a)} = <strong>${tutorFmt(x)}</strong></code></p>`;
            } else {
                const sqrtD = Math.sqrt(D);
                const x1 = (-b - sqrtD) / (2 * a);
                const x2 = (-b + sqrtD) / (2 * a);
                html += `<p>Omdat <strong>D &gt; 0</strong> zijn er <strong>2 oplossingen</strong>:<br>
                <code>x₁ = (${tutorFmt(-b)} − √${tutorFmt(D)}) / ${tutorFmt(2 * a)} = <strong>${tutorFmt(x1)}</strong></code><br>
                <code>x₂ = (${tutorFmt(-b)} + √${tutorFmt(D)}) / ${tutorFmt(2 * a)} = <strong>${tutorFmt(x2)}</strong></code></p>`;
            }
            return html;
        }
    }

    // -----------------------------------------------------------------
    // 4. LINEAIRE VERGELIJKING MET HAAKJES: bijv. 3(x + 4) = 27
    // -----------------------------------------------------------------
    const parenEqMatch = norm.replace(/\s+/g, '').match(/^([+-]?\d+\.?\d*)\(([+-]?\d*\.?\d*)x([+-]\d+\.?\d*)\)=([+-]?\d+\.?\d*)$/);
    if (parenEqMatch) {
        const k = parseFloat(parenEqMatch[1]);
        const mStr = parenEqMatch[2];
        const m = (mStr === '' || mStr === '+') ? 1 : (mStr === '-' ? -1 : parseFloat(mStr));
        const n = parseFloat(parenEqMatch[3]);
        const rhs = parseFloat(parenEqMatch[4]);
        const a = k * m;
        const b = k * n;
        const x = (rhs - b) / a;
        return `
            <p>We lossen deze vergelijking met haakjes stap voor stap op:</p>
            <p><strong>Stap 1 (haakjes wegwerken):</strong><br>
            <code>${tutorFmt(k)} · ${tutorFmt(m)}x + ${tutorFmt(k)} · (${tutorFmt(n)}) = ${tutorFmt(rhs)}</code><br>
            <code>${tutorFmt(a)}x ${b >= 0 ? '+ ' + tutorFmt(b) : '− ' + tutorFmt(Math.abs(b))} = ${tutorFmt(rhs)}</code></p>
            <p><strong>Stap 2 (balansmethode):</strong><br>
            <code>${tutorFmt(a)}x = ${tutorFmt(rhs - b)}</code><br>
            <code>x = ${tutorFmt(rhs - b)} / ${tutorFmt(a)} = <strong>${tutorFmt(x)}</strong></code></p>`;
    }

    // -----------------------------------------------------------------
    // 5. LINEAIRE VERGELIJKING: ax + b = cx + d  OF  ax + b = c
    // -----------------------------------------------------------------
    const cleanEq = norm
        .replace(/los\s*op\s*:?/g, '')
        .replace(/wat\s*is\s*/g, '')
        .replace(/\?/g, '')
        .replace(/\s+/g, '');

    if (cleanEq.includes('=') && cleanEq.includes('x') && !cleanEq.includes('^')) {
        const sides = cleanEq.split('=');
        if (sides.length === 2 && sides[0] && sides[1]) {
            const parseSide = (sideStr) => {
                const tokens = sideStr.replace(/-/g, '+-').split('+').filter(Boolean);
                let xCoef = 0;
                let constant = 0;
                for (const tok of tokens) {
                    if (tok.endsWith('x')) {
                        const cPart = tok.slice(0, -1);
                        if (cPart === '' || cPart === '+') xCoef += 1;
                        else if (cPart === '-') xCoef -= 1;
                        else if (!isNaN(parseFloat(cPart))) xCoef += parseFloat(cPart);
                        else return null;
                    } else if (!isNaN(parseFloat(tok))) {
                        constant += parseFloat(tok);
                    } else {
                        return null;
                    }
                }
                return { xCoef, constant };
            };

            const left = parseSide(sides[0]);
            const right = parseSide(sides[1]);
            if (left && right) {
                const netX = left.xCoef - right.xCoef;
                const netConst = right.constant - left.constant;
                let html = `<p>Laten we deze vergelijking stap voor stap oplossen met de <strong>balansmethode</strong>:</p>`;
                if (right.xCoef !== 0) {
                    html += `<p><strong>Stap 1 (alle x-termen naar links):</strong><br>
                    <code>${tutorFmt(netX)}x ${left.constant >= 0 ? '+ ' + tutorFmt(left.constant) : '− ' + tutorFmt(Math.abs(left.constant))} = ${tutorFmt(right.constant)}</code></p>`;
                }
                html += `<p><strong>${right.xCoef !== 0 ? 'Stap 2' : 'Stap 1'} (losse getallen naar rechts):</strong><br>
                <code>${tutorFmt(netX)}x = ${tutorFmt(netConst)}</code></p>`;

                if (netX === 0) {
                    html += netConst === 0
                        ? `<p>Elke waarde van <code>x</code> klopt (oneindig veel oplossingen).</p>`
                        : `<p>Dit kan niet kloppen, dus er is <strong>geen oplossing</strong>.</p>`;
                } else {
                    const ans = netConst / netX;
                    html += `<p><strong>${right.xCoef !== 0 ? 'Stap 3' : 'Stap 2'} (delen door ${tutorFmt(netX)}):</strong><br>
                    <code>x = ${tutorFmt(netConst)} / ${tutorFmt(netX)} = <strong>${tutorFmt(ans)}</strong></code></p>`;
                }
                return html;
            }
        }
    }

    // -----------------------------------------------------------------
    // 6. HAAKJES WEGWERKEN: (x + a)(x + b) of k(ax + b)
    // -----------------------------------------------------------------
    const foilMatch = norm.replace(/\s+/g, '').match(/\(([a-z])([+-]\d+\.?\d*)\)\(\1([+-]\d+\.?\d*)\)/);
    if (foilMatch) {
        const v = foilMatch[1];
        const p = parseFloat(foilMatch[2]);
        const r = parseFloat(foilMatch[3]);
        const mid = p + r;
        const last = p * r;
        const midStr = mid === 0 ? '' : (mid > 0 ? ` + ${tutorFmt(mid)}${v}` : ` − ${tutorFmt(Math.abs(mid))}${v}`);
        const lastStr = last === 0 ? '' : (last > 0 ? ` + ${tutorFmt(last)}` : ` − ${tutorFmt(Math.abs(last))}`);
        return `
            <p>We werken de dubbele haakjes weg met de <strong>papegaaienbek</strong>:</p>
            <p><strong>Stap 1:</strong> Vermenigvuldig elke term uit het eerste paar met elke term uit het tweede paar:<br>
            <code>${v}·${v} + ${v}·(${tutorFmt(r)}) + (${tutorFmt(p)})·${v} + (${tutorFmt(p)})·(${tutorFmt(r)})</code></p>
            <p><strong>Stap 2:</strong> Neem de gelijksoortige termen samen:<br>
            <code><strong>${v}²${midStr}${lastStr}</strong></code></p>`;
    }

    const singleDistMatch = norm.replace(/\s+/g, '').match(/([+-]?\d+\.?\d*)\(([+-]?\d*\.?\d*)([a-z])([+-]\d+\.?\d*)\)/);
    if (singleDistMatch && !norm.includes('=')) {
        const k = parseFloat(singleDistMatch[1]);
        const mStr = singleDistMatch[2];
        const m = (mStr === '' || mStr === '+') ? 1 : (mStr === '-' ? -1 : parseFloat(mStr));
        const v = singleDistMatch[3];
        const n = parseFloat(singleDistMatch[4]);
        const resA = k * m;
        const resB = k * n;
        return `
            <p>We werken de haakjes weg door <strong>${tutorFmt(k)}</strong> met elke term binnen de haakjes te vermenigvuldigen:</p>
            <p><strong>Stap 1:</strong> <code>${tutorFmt(k)} · ${tutorFmt(m)}${v} + ${tutorFmt(k)} · (${tutorFmt(n)})</code></p>
            <p><strong>Uitkomst:</strong> <code><strong>${tutorFmt(resA)}${v} ${resB >= 0 ? '+ ' + tutorFmt(resB) : '− ' + tutorFmt(Math.abs(resB))}</strong></code></p>`;
    }

    // -----------------------------------------------------------------
    // 7. PROCENTEN, KORTING, TOENAME/AFNAME
    // -----------------------------------------------------------------
    const pctOfMatch = norm.match(/(\d+(?:\.\d+)?)\s*%\s*van\s*(\d+(?:\.\d+)?)/);
    if (pctOfMatch) {
        const pct = parseFloat(pctOfMatch[1]);
        const total = parseFloat(pctOfMatch[2]);
        const factor = pct / 100;
        const ans = factor * total;
        return `
            <p>Zo bereken je <strong>${tutorFmt(pct)}% van ${tutorFmt(total)}</strong>:</p>
            <p><strong>Stap 1:</strong> Zet het percentage om in een decimaal getal door te delen door 100:<br>
            <code>${tutorFmt(pct)} ÷ 100 = ${tutorFmt(factor)}</code></p>
            <p><strong>Stap 2:</strong> Vermenigvuldig met ${tutorFmt(total)}:<br>
            <code>${tutorFmt(factor)} × ${tutorFmt(total)} = <strong>${tutorFmt(ans)}</strong></code></p>`;
    }

    const discountMatch = norm.match(/(\d+(?:\.\d+)?).*?(\d+(?:\.\d+)?)\s*%\s*korting/);
    if (discountMatch) {
        const price = parseFloat(discountMatch[1]);
        const pct = parseFloat(discountMatch[2]);
        const factor = (100 - pct) / 100;
        const newPrice = price * factor;
        return `
            <p>Zo bereken je de nieuwe prijs na <strong>${tutorFmt(pct)}% korting</strong> op <strong>${tutorFmt(price)}</strong>:</p>
            <p><strong>Stap 1:</strong> Je betaalt nog <code>100% − ${tutorFmt(pct)}% = ${tutorFmt(100 - pct)}%</code> (factor <code>${tutorFmt(factor)}</code>).</p>
            <p><strong>Stap 2:</strong> <code>${tutorFmt(factor)} × ${tutorFmt(price)} = <strong>${tutorFmt(newPrice)}</strong></code></p>`;
    }

    const changeMatch = norm.match(/van\s*(\d+(?:\.\d+)?)\s*naar\s*(\d+(?:\.\d+)?)/);
    if (changeMatch) {
        const oud = parseFloat(changeMatch[1]);
        const nieuw = parseFloat(changeMatch[2]);
        if (oud !== 0) {
            const diff = nieuw - oud;
            const pct = (diff / oud) * 100;
            const label = diff >= 0 ? 'toename' : 'afname';
            return `
                <p>We berekenen de procentuele <strong>${label}</strong> van <strong>${tutorFmt(oud)}</strong> naar <strong>${tutorFmt(nieuw)}</strong>:</p>
                <p><strong>Formule:</strong> <code>(nieuw − oud) ÷ oud × 100%</code></p>
                <p><strong>Stap 1:</strong> Verschil: <code>${tutorFmt(nieuw)} − ${tutorFmt(oud)} = ${tutorFmt(diff)}</code></p>
                <p><strong>Stap 2:</strong> <code>(${tutorFmt(diff)} ÷ ${tutorFmt(oud)}) × 100% = <strong>${tutorFmt(Math.abs(pct))}% ${label}</strong></code></p>`;
        }
    }

    // -----------------------------------------------------------------
    // 8. BREUKEN REKENEN (bijv. 2/3 + 1/4, 3/5 * 2/7, 3/4 : 1/2)
    // -----------------------------------------------------------------
    const fracMatch = norm.match(/(-?\d+)\s*\/\s*(\d+)\s*([+\-*/:])\s*(-?\d+)\s*\/\s*(\d+)/);
    if (fracMatch) {
        const n1 = parseInt(fracMatch[1], 10);
        const d1 = parseInt(fracMatch[2], 10);
        const op = fracMatch[3];
        const n2 = parseInt(fracMatch[4], 10);
        const d2 = parseInt(fracMatch[5], 10);

        if (d1 === 0 || d2 === 0) return `<p>Delen door 0 is niet mogelijk in de wiskunde!</p>`;

        if (op === '+' || op === '-') {
            const commonDen = d1 * d2;
            const a1 = n1 * d2;
            const a2 = n2 * d1;
            const resNum = op === '+' ? a1 + a2 : a1 - a2;
            return `
                <p>We gaan de breuken <strong>${n1}/${d1} ${op} ${n2}/${d2}</strong> gelijknamig maken:</p>
                <p><strong>Stap 1 (gelijknamig maken):</strong><br>
                <code>${n1}/${d1} = ${a1}/${commonDen}</code> en <code>${n2}/${d2} = ${a2}/${commonDen}</code></p>
                <p><strong>Stap 2 (tellers ${op === '+' ? 'optellen' : 'aftrekken'} en vereenvoudigen):</strong><br>
                <code>${resNum}/${commonDen} = <strong>${tutorSimplifyFrac(resNum, commonDen)}</strong></code></p>`;
        }
        if (op === '*') {
            const resNum = n1 * n2;
            const resDen = d1 * d2;
            return `
                <p>Bij breuken vermenigvuldigen doe je <strong>teller × teller</strong> en <strong>noemer × noemer</strong>:</p>
                <p><code>(${n1} × ${n2}) / (${d1} × ${d2}) = ${resNum}/${resDen} = <strong>${tutorSimplifyFrac(resNum, resDen)}</strong></code></p>`;
        }
        if (op === '/' || op === ':') {
            const resNum = n1 * d2;
            const resDen = d1 * n2;
            return `
                <p><strong>Delen door een breuk is vermenigvuldigen met het omgekeerde:</strong></p>
                <p><code>${n1}/${d1} ÷ ${n2}/${d2} = ${n1}/${d1} × ${d2}/${n2} = ${resNum}/${resDen} = <strong>${tutorSimplifyFrac(resNum, resDen)}</strong></code></p>`;
        }
    }

    // -----------------------------------------------------------------
    // 9. STATISTIEK: GEMIDDELDE, MEDIAAN & MODUS VAN EEN GETALLENRIJ
    // -----------------------------------------------------------------
    if (q.includes('gemiddelde') || q.includes('mediaan') || q.includes('modus')) {
        const nums = (norm.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
        if (nums.length >= 2) {
            const sorted = [...nums].sort((a, b) => a - b);
            const sum = nums.reduce((acc, v) => acc + v, 0);
            const mean = sum / nums.length;
            const mid = Math.floor(sorted.length / 2);
            const median = sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;

            const freq = {};
            let maxF = 0;
            sorted.forEach(n => { freq[n] = (freq[n] || 0) + 1; if (freq[n] > maxF) maxF = freq[n]; });
            const modes = maxF > 1 ? Object.keys(freq).filter(k => freq[k] === maxF).map(Number) : [];

            return `
                <p>Analyse van de getallenrij: <code>${nums.map(tutorFmt).join(' ; ')}</code></p>
                <p><strong>1. Gemiddelde:</strong> Som ÷ aantal = <code>${tutorFmt(sum)} ÷ ${nums.length} = <strong>${tutorFmt(mean)}</strong></code></p>
                <p><strong>2. Mediaan (middelste getal op volgorde):</strong><br>
                Volgorde: <code>${sorted.map(tutorFmt).join(' ; ')}</code> → <strong>${tutorFmt(median)}</strong></p>
                <p><strong>3. Modus (meest voorkomend):</strong> <strong>${modes.length ? modes.map(tutorFmt).join(' en ') : 'Geen modus (alle getallen komen even vaak voor)'}</strong></p>`;
        }
    }

    // -----------------------------------------------------------------
    // 10. DIRECTE REKENSOMMEN (DEEL-, KEER-, PLUS-, MIN-, WORTEL- & MACHTVRAGEN)
    // -----------------------------------------------------------------
    const strippedMathExpr = norm
        .replace(/kun\s*je\s*(dit\s*)?(voor\s*me\s*)?(uitrekenen|berekenen|oplossen)\s*:?\s*/g, '')
        .replace(/hoeveel\s*is\s*/g, '')
        .replace(/wat\s*is\s*(de\s*uitkomst\s*van\s*)?/g, '')
        .replace(/bereken\s*:?\s*/g, '')
        .replace(/reken\s*uit\s*:?\s*/g, '')
        .replace(/los\s*op\s*:?\s*/g, '')
        .replace(/=\s*\??/g, '')
        .replace(/\?/g, '')
        .trim();

    if (strippedMathExpr && !strippedMathExpr.includes('x') && !strippedMathExpr.includes('y')) {
        const evalResult = tutorEvalSafe(strippedMathExpr);
        if (evalResult !== null) {
            const niceExpr = strippedMathExpr
                .replace(/\*/g, ' × ')
                .replace(/\//g, ' ÷ ')
                .replace(/\s+/g, ' ')
                .trim();
            return `
                <p>Hier is de berekening van <strong>${niceExpr}</strong>:</p>
                <p><strong>Uitkomst:</strong> <code><strong>${tutorFmt(evalResult)}</strong></code></p>`;
        }
    }

    // -----------------------------------------------------------------
    // 11. ALLE STELLINGEN & FORMULES UITGEBREID UITLEGGEN
    // -----------------------------------------------------------------
    if (q.includes('pythagoras')) {
        return `
            <p><strong>Stelling van Pythagoras:</strong> In elke <em>rechthoekige driehoek</em> geldt:</p>
            <p><code>a² + b² = c²</code> (<strong>a</strong> en <strong>b</strong> zijn de rechthoekszijden, <strong>c</strong> is de schuine zijde tegenover de rechte hoek).</p>
            <p><strong>Voorbeeld:</strong> Als <code>a = 6</code> en <code>b = 8</code>:<br>
            1. <code>c² = 6² + 8² = 36 + 64 = 100</code><br>
            2. <code>c = √100 = <strong>10</strong></code></p>`;
    }

    if (q.includes('thales')) {
        return `
            <p><strong>Stelling van Thales:</strong> Als een driehoek <code>ABC</code> in een cirkel ligt en zijde <code>AB</code> is de <strong>middellijn</strong> van die cirkel, dan is de hoek tegenover de middellijn (<code>∠C</code>) altijd een <strong>rechte hoek (90°)</strong>.</p>`;
    }

    if (q.includes('sinusregel') || q.includes('cosinusregel')) {
        return `
            <p><strong>Sinusregel &amp; Cosinusregel</strong> (voor willekeurige driehoeken):</p>
            <p>• <strong>Sinusregel:</strong> <code>a / sin(α) = b / sin(β) = c / sin(γ)</code></p>
            <p>• <strong>Cosinusregel:</strong> <code>c² = a² + b² − 2ab · cos(γ)</code></p>`;
    }

    if (q.includes('stelling')) {
        return `
            <p>Hier zijn de belangrijkste <strong>wiskundige stellingen</strong> op een rij:</p>
            <p>• <strong>Stelling van Pythagoras:</strong> <code>a² + b² = c²</code> (in een rechthoekige driehoek).</p>
            <p>• <strong>Hoekensom driehoek:</strong> De drie hoeken van elke driehoek zijn samen altijd <code>180°</code>.</p>
            <p>• <strong>Hoekensom vierhoek:</strong> De vier hoeken van elke vierhoek zijn samen altijd <code>360°</code>.</p>
            <p>• <strong>Stelling van Thales:</strong> Een driehoek op de middellijn van een cirkel heeft altijd een hoek van <code>90°</code>.</p>
            <p>• <strong>F- en Z-hoeken:</strong> Bij evenwijdige lijnen zijn F-hoeken gelijk en Z-hoeken gelijk.</p>`;
    }

    if (q.includes('abc') || q.includes('discriminant')) {
        return `
            <p><strong>De abc-formule</strong> (voor <code>ax² + bx + c = 0</code>):</p>
            <p><strong>Stap 1:</strong> Bereken de discriminant: <code>D = b² − 4ac</code></p>
            <p><strong>Stap 2:</strong><br>
            • <code>D &gt; 0</code> → 2 oplossingen: <code>x = (−b ± √D) / (2a)</code><br>
            • <code>D = 0</code> → 1 oplossing: <code>x = −b / (2a)</code><br>
            • <code>D &lt; 0</code> → geen oplossingen</p>`;
    }

    if (q.includes('sin') || q.includes('cos') || q.includes('tan') || q.includes('soscastoa') || q.includes('goniometrie')) {
        return `
            <p><strong>Goniometrie (SOS CASTOA)</strong> in een rechthoekige driehoek:</p>
            <p>• <strong>SOS:</strong> <code>sin(hoek) = Overstaande rechthoekszijde / Schuine zijde</code><br>
            • <strong>CAS:</strong> <code>cos(hoek) = Aanliggende rechthoekszijde / Schuine zijde</code><br>
            • <strong>TOA:</strong> <code>tan(hoek) = Overstaande rechthoekszijde / Aanliggende rechthoekszijde</code></p>`;
    }

    if (q.includes('macht') || q.includes('machten')) {
        return `
            <p><strong>Rekenregels voor machten:</strong></p>
            <p>• <strong>Vermenigvuldigen:</strong> <code>aᵖ · aᵠ = aᵖ⁺ᵠ</code> (exponenten optellen)<br>
            • <strong>Delen:</strong> <code>aᵖ / aᵠ = aᵖ⁻ᵠ</code> (exponenten aftrekken)<br>
            • <strong>Macht van een macht:</strong> <code>(aᵖ)ᵠ = aᵖ·ᵠ</code> (exponenten vermenigvuldigen)<br>
            • <strong>Macht 0:</strong> <code>a⁰ = 1</code> (voor <code>a ≠ 0</code>)</p>`;
    }

    if (q.includes('formule') || q.includes('oppervlakte') || q.includes('omtrek') || q.includes('inhoud') || q.includes('cirkel') || q.includes('driehoek')) {
        return `
            <p>Hier zijn de belangrijkste <strong>wiskundeformules</strong> overzichtelijk bij elkaar:</p>
            <p>• <strong>Lineaire formule:</strong> <code>y = ax + b</code> (<code>a</code> = hellingsgetal/richtingscoëfficiënt, <code>b</code> = startgetal)<br>
            • <strong>Kwadratische formule:</strong> <code>y = ax² + bx + c</code> (parabool)<br>
            • <strong>Oppervlakte driehoek:</strong> <code>0,5 × zijde × bijbehorende hoogte</code><br>
            • <strong>Oppervlakte parallellogram:</strong> <code>zijde × bijbehorende hoogte</code><br>
            • <strong>Cirkel:</strong> <code>Omtrek = 2 · π · r</code> en <code>Oppervlakte = π · r²</code><br>
            • <strong>Inhoud balk / cilinder:</strong> <code>oppervlakte grondvlak × hoogte</code><br>
            • <strong>Inhoud piramide / kegel:</strong> <code>1/3 × oppervlakte grondvlak × hoogte</code><br>
            • <strong>Snelheid:</strong> <code>afstand = snelheid × tijd</code></p>`;
    }

    if (q.includes('afgeleide') || q.includes('differenti')) {
        return `
            <p><strong>Differentiëren (afgeleide bepalen):</strong></p>
            <p>Bij <code>f(x) = a · xⁿ</code> geldt: <code>f'(x) = a · n · xⁿ⁻¹</code>. Een los getal wordt <code>0</code>.</p>
            <p><strong>Voorbeeld:</strong> Bij <code>f(x) = 4x³ + 5x − 9</code> is <code>f'(x) = 12x² + 5</code>.</p>`;
    }

    if (q.includes('integraal') || q.includes('integreren') || q.includes('primitieve')) {
        return `
            <p><strong>Integreren / Primitiveren:</strong></p>
            <p>De primitieve van <code>f(x) = xⁿ</code> is <code>F(x) = (1 / (n + 1)) · xⁿ⁺¹ + C</code> (voor <code>n ≠ −1</code>).</p>`;
    }

    return `
        <p>Ik help je graag met deze wiskundevraag! Typ gerust je directe som of opdracht (bijvoorbeeld <code>144 gedeeld door 12</code>, <code>3 tot de macht 4</code>, <code>2x + 7 = 19</code> of <code>x^2 - 5x + 6 = 0</code>), dan reken ik hem direct stap voor stap voor je uit.</p>
        <p>Je kunt ook vragen naar een specifieke <strong>stelling</strong> (zoals <em>Pythagoras</em> of <em>Thales</em>) of <strong>formule</strong> (zoals <em>oppervlakte</em>, <em>inhoud</em>, <em>lineair</em> of <em>abc-formule</em>).</p>`;
}

// =====================================================================
// 9. GEHEIM KUIKENTJE (EASTER EGG & PIEP-TELLER)
// =====================================================================
let lastChickSpotIndex = -1;

function randomizeChickPosition() {
    const chickBtn = document.getElementById('secretChickBtn');
    const dashboardSection = document.getElementById('view-dashboard');
    if (!chickBtn || !dashboardSection) return;

    // Zoek alle 4 hoofdkaarten op het dashboard
    const cardsGrid = dashboardSection.querySelector('.grid');
    if (!cardsGrid) return;
    const cards = Array.from(cardsGrid.children);

    // Kies een willekeurige kaart en hoek/positie (niet 2x achter elkaar dezelfde)
    const spots = [
        { cardIndex: 0, classes: 'absolute -top-4 right-5 z-0' },
        { cardIndex: 0, classes: 'absolute -top-4 left-6 z-0' },
        { cardIndex: 1, classes: 'absolute -top-4 right-5 z-0' },
        { cardIndex: 1, classes: 'absolute -top-4 left-6 z-0' },
        { cardIndex: 2, classes: 'absolute -top-4 right-5 z-0' },
        { cardIndex: 2, classes: 'absolute -top-4 left-6 z-0' },
        { cardIndex: 3, classes: 'absolute -top-4 right-4 z-0' },
        { cardIndex: 3, classes: 'absolute -top-4 left-6 z-0' }
    ];

    let chosenIndex;
    do {
        chosenIndex = Math.floor(Math.random() * spots.length);
    } while (chosenIndex === lastChickSpotIndex && spots.length > 1);
    lastChickSpotIndex = chosenIndex;

    const spot = spots[chosenIndex];
    const targetCard = cards[spot.cardIndex];
    if (!targetCard) return;

    // Zorg dat de doelkaart 'relative' heeft zodat het kuikentje erboven kan uitpiepen
    targetCard.classList.add('relative');

    // Verplaats het kuikentje naar de nieuwe kaart en hoek
    chickBtn.className = `${spot.classes} w-10 h-10 flex items-center justify-center rounded-full focus:outline-none cursor-pointer opacity-85 hover:opacity-100 transition-opacity`;
    targetCard.prepend(chickBtn);
}

const CHICK_BONUS_QUESTIONS = [
    {
        id: 'h1_1',
        paragraph: '§ 1.1 Symmetrie & Vlakke figuren',
        illustration: `<svg class="w-40 h-28" viewBox="0 0 180 120" fill="none"><rect x="45" y="25" width="90" height="70" rx="4" fill="#1e293b" stroke="#8172f8" stroke-width="2.5"/><line x1="90" y1="12" x2="90" y2="108" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 4"/><line x1="30" y1="60" x2="150" y2="60" stroke="#f59e0b" stroke-width="2" stroke-dasharray="5 4"/></svg>`,
        question: 'Hoeveel symmetrieassen heeft een gewone rechthoek (die geen vierkant is)?',
        type: 'mc',
        options: ['1 symmetrieas', '2 symmetrieassen', '4 symmetrieassen', 'Oneindig veel'],
        correctIndex: 1,
        explanation: 'Een rechthoek heeft precies 2 symmetrieassen: één verticaal door het midden en één horizontaal door het midden.'
    },
    {
        id: 'h1_2',
        paragraph: '§ 1.2 Hoeken in driehoeken',
        illustration: `<svg class="w-44 h-28" viewBox="0 0 190 120" fill="none"><polygon points="30,98 160,98 108,24" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/><text x="48" y="92" fill="#e2e8f0" font-size="11" font-weight="bold">52°</text><text x="132" y="92" fill="#e2e8f0" font-size="11" font-weight="bold">68°</text><text x="103" y="46" fill="#fbbf24" font-size="12" font-weight="bold">?</text></svg>`,
        question: 'In driehoek ABC is ∠A = 52° en ∠B = 68°. Hoeveel graden is ∠C?',
        type: 'input',
        placeholder: 'Antwoord in graden...',
        unit: '°',
        acceptedAnswers: ['60', '60°'],
        explanation: 'De hoekensom van een driehoek is 180°. Dus ∠C = 180° − 52° − 68° = 60°.'
    },
    {
        id: 'h1_3',
        paragraph: '§ 1.6 Hoeken in vierhoeken',
        illustration: `<svg class="w-44 h-28" viewBox="0 0 190 120" fill="none"><polygon points="40,95 145,95 162,32 58,28" fill="#1e293b" stroke="#34d399" stroke-width="2.5"/><text x="50" y="88" fill="#e2e8f0" font-size="11" font-weight="bold">110°</text><text x="122" y="88" fill="#e2e8f0" font-size="11" font-weight="bold">75°</text><text x="132" y="47" fill="#e2e8f0" font-size="11" font-weight="bold">95°</text><text x="64" y="45" fill="#fbbf24" font-size="12" font-weight="bold">?</text></svg>`,
        question: 'In vierhoek PQRS zijn drie hoeken 110°, 75° en 95°. Hoeveel graden is de vierde hoek?',
        type: 'input',
        placeholder: 'Aantal graden...',
        unit: '°',
        acceptedAnswers: ['80', '80°'],
        explanation: 'De hoekensom van een vierhoek is 360°. Dus 360° − 110° − 75° − 95° = 80°.'
    }
];

let chickState = {
    piepCount: 0,
    championUnlocked: false,
    currentQuestion: null,
    selectedMcIndex: null,
    attemptsOnCurrent: 0,
    completedOnCurrent: false
};

function updatePiepCounterUI(animate = false) {
    const countText = document.getElementById('piepCountText');
    const piepBadge = document.getElementById('piepHeaderBadge');
    const secretBadge = document.getElementById('secretTitleHeaderBadge');

    if (countText) countText.textContent = String(chickState.piepCount);
    if (animate && piepBadge) {
        piepBadge.classList.remove('piep-badge-pop');
        void piepBadge.offsetWidth;
        piepBadge.classList.add('piep-badge-pop');
    }
    if (chickState.championUnlocked && secretBadge) {
        secretBadge.classList.remove('hidden');
        secretBadge.classList.add('flex');
    }
}

function handlePiepBadgeClick() {
    openChickBonusModal();
    if (!chickState.currentQuestion || chickState.completedOnCurrent) loadRandomChickQuestion();
}

function triggerSecretChick(event) {
    if (event) event.stopPropagation();
    const overlay = document.getElementById('chickJumpOverlay');
    const sprite = document.getElementById('chickJumpSprite');
    if (overlay && sprite) {
        overlay.classList.remove('hidden');
        sprite.classList.remove('animate-chick-pop');
        void sprite.offsetWidth;
        sprite.classList.add('animate-chick-pop');
    }
    setTimeout(() => {
        if (overlay) overlay.classList.add('hidden');
        randomizeChickPosition(); // Verstop het kuikentje op een nieuwe plek!
        openChickBonusModal();
        if (!chickState.currentQuestion || chickState.completedOnCurrent) loadRandomChickQuestion();
    }, 680);
}

function openChickBonusModal() {
    document.getElementById('chickBonusModal').classList.remove('hidden');
    if (!chickState.currentQuestion) loadRandomChickQuestion();
}

function closeChickBonusModal() {
    document.getElementById('chickBonusModal').classList.add('hidden');
}

function loadRandomChickQuestion() {
    const others = CHICK_BONUS_QUESTIONS.filter(q => !chickState.currentQuestion || q.id !== chickState.currentQuestion.id);
    const chosen = others[Math.floor(Math.random() * others.length)];

    chickState.currentQuestion = chosen;
    chickState.selectedMcIndex = null;
    chickState.attemptsOnCurrent = 0;
    chickState.completedOnCurrent = false;

    document.getElementById('bonusParagraphBadge').textContent = chosen.paragraph;
    document.getElementById('bonusIllustrationContainer').innerHTML = chosen.illustration;
    document.getElementById('bonusQuestionText').textContent = chosen.question;
    document.getElementById('bonusFeedbackBox').classList.add('hidden');
    document.getElementById('bonusCompletedIndicator').classList.add('hidden');

    const checkBtn = document.getElementById('checkBonusBtn');
    checkBtn.disabled = false;
    checkBtn.classList.remove('opacity-50', 'cursor-not-allowed');

    const answerArea = document.getElementById('bonusAnswerArea');
    if (chosen.type === 'mc') {
        answerArea.innerHTML = `<div class="grid grid-cols-1 sm:grid-cols-2 gap-2">${chosen.options.map((opt, idx) => `
            <button type="button" onclick="selectChickMcOption(${idx})" id="chickMcOpt_${idx}" class="chick-mc-btn text-left px-3.5 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:border-fiowis-primary text-xs sm:text-sm font-medium text-gray-200 transition flex items-center space-x-2">
                <span class="w-5 h-5 rounded-full bg-white/10 text-[11px] font-bold flex items-center justify-center shrink-0">${String.fromCharCode(65 + idx)}</span>
                <span>${opt}</span>
            </button>`).join('')}</div>`;
    } else {
        answerArea.innerHTML = `
            <div class="flex items-center space-x-2">
                <input type="text" id="bonusTextInput" onkeydown="if(event.key==='Enter') checkChickBonusAnswer()" placeholder="${chosen.placeholder}" class="flex-1 bg-black/50 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-fiowis-primary">
                <span class="px-3 py-2.5 rounded-xl bg-white/10 text-gray-300 text-xs font-bold">${chosen.unit}</span>
            </div>`;
    }
}

function selectChickMcOption(idx) {
    if (chickState.completedOnCurrent) return;
    chickState.selectedMcIndex = idx;
    document.querySelectorAll('.chick-mc-btn').forEach((btn, i) => {
        btn.classList.toggle('border-fiowis-primary', i === idx);
        btn.classList.toggle('bg-fiowis-primary/20', i === idx);
    });
}

function spawnChickConfetti() {
    const container = document.getElementById('chickConfettiContainer');
    if (!container) return;
    container.innerHTML = '';
    const colors = ['#facc15', '#8172f8', '#10b981', '#38bdf8', '#fb7185'];
    for (let i = 0; i < 24; i++) {
        const piece = document.createElement('span');
        piece.className = 'confetti-piece';
        piece.style.left = `${Math.random() * 94 + 3}%`;
        piece.style.top = `${Math.random() * 14}%`;
        piece.style.backgroundColor = colors[i % colors.length];
        piece.style.animationDelay = `${Math.random() * 0.25}s`;
        container.appendChild(piece);
    }
}

function checkChickBonusAnswer() {
    const q = chickState.currentQuestion;
    if (!q || chickState.completedOnCurrent) return;

    let isCorrect = false;
    if (q.type === 'mc') {
        if (chickState.selectedMcIndex === null) return;
        isCorrect = chickState.selectedMcIndex === q.correctIndex;
    } else {
        const input = document.getElementById('bonusTextInput');
        const val = (input?.value || '').trim().toLowerCase().replace(/\s+/g, '');
        if (!val) return;
        isCorrect = q.acceptedAnswers.map(a => a.toLowerCase().replace(/\s+/g, '')).includes(val);
    }

    chickState.attemptsOnCurrent++;
    const feedbackBox = document.getElementById('bonusFeedbackBox');
    feedbackBox.classList.remove('hidden', 'bg-emerald-500/15', 'border-emerald-400/40', 'text-emerald-200', 'bg-rose-500/15', 'border-rose-400/40', 'text-rose-200');

    if (isCorrect) {
        chickState.completedOnCurrent = true;
        const firstTry = chickState.attemptsOnCurrent === 1;
        addXP(firstTry ? 30 : 15);

        if (firstTry) {
            chickState.piepCount++;
            if (!chickState.championUnlocked) {
                chickState.championUnlocked = true;
                document.getElementById('secretChampionRewardBox').classList.remove('hidden');
            }
            updatePiepCounterUI(true);
        }

        spawnChickConfetti();
        feedbackBox.classList.add('bg-emerald-500/15', 'border-emerald-400/40', 'text-emerald-200');
        feedbackBox.innerHTML = `<div class="font-bold">🎉 Piep-piep! Helemaal goed!</div><div>${q.explanation}</div>`;

        document.getElementById('bonusCompletedIndicator').classList.remove('hidden');
        document.getElementById('bonusCompletedIndicator').classList.add('flex');
        const checkBtn = document.getElementById('checkBonusBtn');
        checkBtn.disabled = true;
        checkBtn.classList.add('opacity-50', 'cursor-not-allowed');
    } else {
        feedbackBox.classList.add('bg-rose-500/15', 'border-rose-400/40', 'text-rose-200');
        feedbackBox.innerHTML = `<div class="font-bold">🐥 Piep... nog niet helemaal!</div><div>Probeer het nog eens!</div>`;
    }
}

// =====================================================================
// 10. INITIALISATIE BIJ OPSTARTEN
// =====================================================================
window.addEventListener('resize', () => {
    if (currentView === 'tools') {
        if (currentToolTab === 'passer') resizeCompassCanvas();
        if (currentToolTab === 'graph') drawGraph();
    }
    if (currentView === '3d') resize3DScene();
});

document.addEventListener('DOMContentLoaded', () => {
    loadPracticeQuestion();
    solveABC();
    solvePythagoras();
    updatePointsUI();
    updateWalletAndShopUI();
    setupCompassEvents();
    updateCompassCalculations();
    updateStreakUI();
    updatePiepCounterUI(false);
    randomizeChickPosition(); // Zet het kuikentje bij opstarten op een willekeurige plek
});