/* ==========================================================================
   main.js - Einstiegspunkt für alle Seiten (ES-Modul)

   Auf jeder Seite: Footer mit den Rechtlich-Links rendern.
   Nur auf index.html: Routing, Workout-Ablauf und Timer.

   Routen (Hash):
     #/                 Menü
     #/workout/<id>     Workout
   Alles andere leitet auf /404.html.

   Phasen (body[data-phase]): idle -> hold -> rest -> idle ... -> done
   ========================================================================== */

import { programs, getProgram, pauseImages } from './programs.js';
import * as UI from './components.js';

function initApp() {
    var PAUSE_OPTIONS = [30, 60, 90];
    var DEFAULT_PAUSE = 60;
    var SLIDE_INTERVAL_MS = 4500;
    var RING = 439.82; /* 2 * PI * 70, passt zu --ring-circumference */

    var STORE_PAUSE = 'pubsec.pauseSeconds';
    var STORE_SOUND = 'pubsec.sound';

    /* ---------- DOM ---------- */
    function $(id) { return document.getElementById(id); }

    var views = { menu: $('view-menu'), workout: $('view-workout'), finish: $('view-finish') };
    var dom = {
        programList: $('program-list'),
        pauseSlotMenu: $('pause-slot-menu'),
        pauseSlotWorkout: $('pause-slot-workout'),
        abort: $('btn-abort'),
        sound: $('btn-sound'),
        badge: $('workout-badge'),
        title: $('workout-title'),
        totalText: $('total-text'),
        totalBar: $('total-bar'),
        totalTrack: $('total-track'),
        setText: $('set-text'),
        setBar: $('set-bar'),
        setTrack: $('set-track'),
        stage: $('stage'),
        caption: $('stage-caption'),
        name: $('exercise-name'),
        target: $('exercise-target'),
        core: $('core-btn'),
        coreLabel: $('core-label'),
        coreValue: $('core-value'),
        coreProgress: $('core-progress'),
        coreHint: $('core-hint'),
        extra: $('btn-extra'),
        status: $('sr-status'),
        finishSets: $('finish-sets'),
        finishExercises: $('finish-exercises'),
        finishMinutes: $('finish-minutes')
    };

    var slideshow = UI.createSlideshow(dom.stage, dom.caption);

    /* ---------- Zustand ---------- */
    var state = {
        program: null,
        plan: [],          /* [{ ex, sets }], sets ist veränderbar (Zusatzsatz) */
        exIndex: 0,
        setIndex: 0,
        completedSets: 0,
        totalSets: 0,
        phase: 'idle',
        pauseSeconds: loadPause(),
        sound: loadSound(),
        startedAt: 0
    };

    var clock = null;       /* { t0, duration, id, onTick, onDone } */
    var wakeLock = null;
    var audioCtx = null;
    var pauseSelectors = [];

    /* ---------- Speicher (kann in privaten Fenstern fehlschlagen) ---------- */
    function readStore(key) {
        try { return window.localStorage.getItem(key); } catch (e) { return null; }
    }

    function writeStore(key, value) {
        try { window.localStorage.setItem(key, value); } catch (e) { /* ignorieren */ }
    }

    function loadPause() {
        var n = Number(readStore(STORE_PAUSE));
        return PAUSE_OPTIONS.indexOf(n) !== -1 ? n : DEFAULT_PAUSE;
    }

    function loadSound() {
        return readStore(STORE_SOUND) !== 'off';
    }

    /* ---------- Phase und Anzeige ---------- */
    function setPhase(phase) {
        state.phase = phase;
        document.body.dataset.phase = phase;
    }

    function announce(text) {
        dom.status.textContent = text;
    }

    function setRing(fraction) {
        dom.coreProgress.style.strokeDashoffset = String(RING * (1 - Math.max(0, Math.min(1, fraction))));
    }

    function clearRing() {
        dom.coreProgress.style.strokeDashoffset = '';
    }

    function setCore(label, value, isTime) {
        dom.coreLabel.textContent = label;
        dom.coreValue.textContent = value;
        dom.coreValue.classList.toggle('is-time', Boolean(isTime));
    }

    function setBar(fill, track, percent) {
        var rounded = Math.round(percent);
        fill.style.width = rounded + '%';
        track.setAttribute('aria-valuenow', String(rounded));
    }

    function renderTotal() {
        var percent = state.totalSets ? (state.completedSets / state.totalSets) * 100 : 0;
        dom.totalText.textContent = Math.round(percent) + ' %';
        setBar(dom.totalBar, dom.totalTrack, percent);
    }

    function currentEntry() {
        return state.plan[state.exIndex];
    }

    /* ---------- Timer (zeitstempelbasiert, driftet im Hintergrund nicht) ---------- */
    function stopClock() {
        if (clock) clearInterval(clock.id);
        clock = null;
    }

    function startClock(durationMs, onTick, onDone) {
        stopClock();
        var c = { t0: performance.now(), duration: durationMs, id: 0, onTick: onTick, onDone: onDone };
        clock = c;
        c.id = setInterval(tickClock, 100);
        tickClock();
    }

    function tickClock() {
        if (!clock) return;
        var c = clock;
        var remaining = Math.max(0, c.duration - (performance.now() - c.t0));
        c.onTick(remaining, c.duration);
        if (remaining <= 0 && clock === c) {
            stopClock();
            c.onDone();
        }
    }

    /* ---------- Signal ---------- */
    function beep(frequency, durationMs, delayMs) {
        if (!state.sound) return;
        try {
            var Ctx = window.AudioContext || window.webkitAudioContext;
            if (!Ctx) return;
            audioCtx = audioCtx || new Ctx();
            if (audioCtx.state === 'suspended') audioCtx.resume();
            var start = audioCtx.currentTime + (delayMs || 0) / 1000;
            var osc = audioCtx.createOscillator();
            var gain = audioCtx.createGain();
            osc.type = 'sine';
            osc.frequency.value = frequency;
            gain.gain.setValueAtTime(0.0001, start);
            gain.gain.exponentialRampToValueAtTime(0.18, start + 0.02);
            gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
            osc.connect(gain);
            gain.connect(audioCtx.destination);
            osc.start(start);
            osc.stop(start + durationMs / 1000 + 0.05);
        } catch (e) { /* Audio ist optional */ }
    }

    function signalEnd() {
        beep(880, 140, 0);
        beep(1175, 200, 190);
        if (navigator.vibrate) navigator.vibrate([120, 60, 180]);
    }

    function renderSound() {
        dom.sound.setAttribute('aria-pressed', String(state.sound));
        dom.sound.setAttribute('aria-label', state.sound ? 'Signalton ausschalten' : 'Signalton einschalten');
        UI.setIcon(dom.sound, state.sound ? 'soundOn' : 'soundOff');
    }

    /* ---------- Display wach halten ---------- */
    function requestWakeLock() {
        if (!('wakeLock' in navigator) || wakeLock) return;
        navigator.wakeLock.request('screen').then(function (lock) {
            wakeLock = lock;
            lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
        }).catch(function () { /* nicht verfügbar */ });
    }

    function releaseWakeLock() {
        if (wakeLock) {
            wakeLock.release().catch(function () {});
            wakeLock = null;
        }
    }

    /* ---------- Workout-Ablauf ---------- */
    function startWorkout(program) {
        slideshow.stop();
        stopClock();

        state.program = program;
        state.plan = program.exercises.map(function (ex) { return { ex: ex, sets: ex.sets }; });
        state.exIndex = 0;
        state.setIndex = 0;
        state.completedSets = 0;
        state.totalSets = state.plan.reduce(function (sum, entry) { return sum + entry.sets; }, 0);
        state.startedAt = Date.now();

        dom.title.textContent = program.title;
        dom.badge.textContent = program.badge || '';
        dom.badge.hidden = !program.badge;

        showView('workout');
        requestWakeLock();
        renderIdle();
    }

    function leaveWorkout() {
        slideshow.stop();
        stopClock();
        releaseWakeLock();
        clearRing();
        setPhase('idle');
        state.program = null;
    }

    function renderIdle() {
        var entry = currentEntry();
        var ex = entry.ex;
        var setNumber = state.setIndex + 1;
        var isHold = ex.type === 'hold';

        setPhase('idle');
        clearRing();
        slideshow.showStatic({ src: ex.image, alt: ex.name });

        dom.name.textContent = ex.name;
        dom.target.textContent = ex.target;

        if (entry.sets > 1) {
            dom.setText.textContent = 'Satz ' + setNumber + ' von ' + entry.sets;
        } else {
            dom.setText.textContent = isHold ? 'Halten, ' + ex.holdSeconds + ' s' : 'Ein Satz';
        }
        setBar(dom.setBar, dom.setTrack, (setNumber / entry.sets) * 100);
        renderTotal();

        var isLastSet = setNumber === entry.sets;
        if (isHold) {
            setCore('Halten', 'Start ' + ex.holdSeconds + ' s', false);
            dom.coreHint.textContent = 'Tippen startet den Countdown';
        } else {
            setCore(entry.sets > 1 ? 'Satz ' + setNumber : 'Satz', isLastSet ? 'Übung beenden' : 'Satz beenden', false);
            dom.coreHint.textContent = 'Tippen, sobald der Satz fertig ist';
        }
        dom.core.disabled = false;

        /* Zusatzsatz nur im letzten regulären Satz anbieten */
        dom.extra.hidden = !(ex.allowOptional && isLastSet && entry.sets === ex.sets);

        announce(ex.name + ', ' + dom.setText.textContent);
    }

    function onCoreClick() {
        if (state.phase === 'idle') {
            var ex = currentEntry().ex;
            if (ex.type === 'hold') startHold(ex.holdSeconds);
            else completeSet();
        } else if (state.phase === 'rest') {
            endRest();
        }
    }

    function startHold(seconds) {
        setPhase('hold');
        dom.extra.hidden = true;
        dom.core.disabled = true;
        dom.coreHint.textContent = 'Position halten';
        setCore('Halten', String(seconds), true);
        setRing(0);
        announce('Halten, ' + seconds + ' Sekunden');

        var lastShown = -1;
        startClock(seconds * 1000, function (remaining, duration) {
            setRing(1 - remaining / duration);
            var shown = Math.ceil(remaining / 1000);
            if (shown !== lastShown) {
                lastShown = shown;
                dom.coreValue.textContent = shown + 's';
            }
        }, function () {
            dom.core.disabled = false;
            completeSet();
        });
    }

    function completeSet() {
        state.completedSets += 1;
        renderTotal();

        var isLastExercise = state.exIndex === state.plan.length - 1;
        var isLastSet = state.setIndex === currentEntry().sets - 1;

        if (isLastExercise && isLastSet) {
            finishWorkout();
        } else {
            startRest();
        }
    }

    function nextStep() {
        var entry = currentEntry();
        if (state.setIndex < entry.sets - 1) {
            return { exIndex: state.exIndex, setIndex: state.setIndex + 1 };
        }
        return { exIndex: state.exIndex + 1, setIndex: 0 };
    }

    function startRest() {
        var next = nextStep();
        var nextEntry = state.plan[next.exIndex];
        var sameExercise = next.exIndex === state.exIndex;

        setPhase('rest');
        dom.extra.hidden = true;
        dom.core.disabled = false;

        dom.name.textContent = 'Pause';
        dom.target.textContent = sameExercise
            ? 'Danach: Satz ' + (next.setIndex + 1) + ' von ' + nextEntry.sets
            : 'Danach: ' + nextEntry.ex.name;
        dom.coreHint.textContent = 'Tippen überspringt die Pause';

        /* Bildershow: zuerst die nächste Übung, dann die Pausenbilder im Kreis */
        var items = [{
            src: nextEntry.ex.image,
            alt: nextEntry.ex.name,
            caption: 'Als Nächstes: ' + nextEntry.ex.name
        }].concat(pauseImages);
        slideshow.startRotation(items, SLIDE_INTERVAL_MS);

        announce('Pause, ' + state.pauseSeconds + ' Sekunden');
        runRestClock(state.pauseSeconds * 1000);
    }

    function runRestClock(durationMs) {
        var lastShown = -1;
        setCore('Pause', String(Math.ceil(durationMs / 1000)), true);
        startClock(durationMs, function (remaining, duration) {
            setRing(remaining / duration);
            var shown = Math.ceil(remaining / 1000);
            if (shown !== lastShown) {
                lastShown = shown;
                dom.coreValue.textContent = shown + 's';
            }
        }, function () {
            signalEnd();
            endRest();
        });
    }

    function endRest() {
        stopClock();
        slideshow.stop();
        var next = nextStep();
        state.exIndex = next.exIndex;
        state.setIndex = next.setIndex;
        renderIdle();
    }

    function addExtraSet() {
        if (state.phase !== 'idle') return;
        currentEntry().sets += 1;
        state.totalSets += 1;
        completeSet();
    }

    function finishWorkout() {
        slideshow.stop();
        stopClock();
        releaseWakeLock();
        clearRing();
        setPhase('done');

        var minutes = Math.max(1, Math.round((Date.now() - state.startedAt) / 60000));
        dom.finishSets.textContent = String(state.completedSets);
        dom.finishExercises.textContent = String(state.plan.length);
        dom.finishMinutes.textContent = String(minutes);

        showView('finish');
        announce('Mission abgeschlossen');
        beep(659, 160, 0);
        beep(880, 160, 200);
        beep(1319, 320, 400);
    }

    /* ---------- Pausenzeit ---------- */
    function setPauseSeconds(seconds) {
        state.pauseSeconds = seconds;
        writeStore(STORE_PAUSE, String(seconds));
        pauseSelectors.forEach(function (sel) { sel.setValue(seconds); });

        /* Läuft gerade eine Pause, gilt die neue Länge ab Pausenbeginn */
        if (state.phase === 'rest' && clock) {
            var elapsed = performance.now() - clock.t0;
            var newDuration = seconds * 1000;
            if (elapsed >= newDuration) {
                signalEnd();
                endRest();
            } else {
                var t0 = clock.t0;
                runRestClock(newDuration);
                clock.t0 = t0;
                tickClock();
            }
        }
    }

    /* ---------- Views und Routing ---------- */
    function showView(name) {
        Object.keys(views).forEach(function (key) {
            views[key].hidden = key !== name;
        });
        var titles = {
            menu: 'PubSec Fitness Drive',
            workout: (state.program ? state.program.title + ' | ' : '') + 'PubSec Fitness Drive',
            finish: 'Mission abgeschlossen | PubSec Fitness Drive'
        };
        document.title = titles[name];
        window.scrollTo(0, 0);

        var heading = views[name].querySelector('h1');
        if (heading) {
            heading.setAttribute('tabindex', '-1');
            heading.focus({ preventScroll: true });
        }
    }

    function parseRoute() {
        var raw = location.hash.replace(/^#\/?/, '');
        if (raw === '' || raw === 'menu') return { name: 'menu' };
        var match = raw.match(/^workout\/([^/]+)$/);
        if (match) return { name: 'workout', id: decodeURIComponent(match[1]) };
        return null;
    }

    function goNotFound() {
        window.location.replace('/404.html');
    }

    function route() {
        var r = parseRoute();
        if (!r) return goNotFound();

        if (r.name === 'menu') {
            if (state.program) leaveWorkout();
            showView('menu');
            return;
        }

        var program = getProgram(r.id);
        if (!program) return goNotFound();

        /* Hash-Wechsel auf dasselbe Programm während des Workouts ignorieren */
        if (state.program && state.program.id === program.id && state.phase !== 'done') return;
        startWorkout(program);
    }

    function goMenu() {
        if (location.hash === '#/' || location.hash === '') {
            route();
        } else {
            location.hash = '#/';
        }
    }

    /* ---------- Initialisierung ---------- */
    function init() {
        programs.forEach(function (program) {
            dom.programList.appendChild(UI.createProgramCard(program));
        });

        [dom.pauseSlotMenu, dom.pauseSlotWorkout].forEach(function (slot) {
            var selector = UI.createPauseSelector({
                options: PAUSE_OPTIONS,
                value: state.pauseSeconds,
                onChange: setPauseSeconds
            });
            pauseSelectors.push(selector);
            slot.appendChild(selector.element);
        });

        dom.core.addEventListener('click', onCoreClick);
        dom.extra.addEventListener('click', addExtraSet);

        dom.abort.addEventListener('click', function () {
            if (state.completedSets === 0) {
                goMenu();
                return;
            }
            UI.confirmDialog({
                title: 'Workout abbrechen?',
                message: 'Der Fortschritt geht verloren.',
                confirmLabel: 'Workout beenden',
                cancelLabel: 'Weitermachen',
                danger: true
            }).then(function (confirmed) {
                if (confirmed) goMenu();
            });
        });

        document.querySelectorAll('[data-action="menu"]').forEach(function (btn) {
            btn.addEventListener('click', goMenu);
        });

        dom.sound.addEventListener('click', function () {
            state.sound = !state.sound;
            writeStore(STORE_SOUND, state.sound ? 'on' : 'off');
            renderSound();
            if (state.sound) beep(880, 120, 0);
        });

        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'visible') {
                tickClock();
                if (state.program && state.phase !== 'done') requestWakeLock();
            }
        });

        window.addEventListener('hashchange', route);

        renderSound();
        route();
        registerServiceWorker();
    }

    function registerServiceWorker() {
        if (!('serviceWorker' in navigator)) return;
        navigator.serviceWorker.register('/sw.js').catch(function () { /* optional */ });
    }

    init();
}

/* ---------- Start ---------- */
UI.renderFooter();
UI.renderRequestedPath();

if (document.getElementById('view-menu')) initApp();
