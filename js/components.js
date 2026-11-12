/* ==========================================================================
   components.js - UI-Bausteine (ES-Modul)
   Alle Texte laufen über textContent, Daten aus programs.js werden nie
   als HTML interpretiert.
   ========================================================================== */

/* ---------- Hilfsfunktionen ---------- */

export function el(tag, props, children) {
    let node = document.createElement(tag);
    let key;
    props = props || {};
    for (key in props) {
        if (!Object.prototype.hasOwnProperty.call(props, key)) continue;
        if (key === 'class') node.className = props[key];
        else if (key === 'text') node.textContent = props[key];
        else node.setAttribute(key, props[key]);
    }
    (children || []).forEach(function (child) {
        if (child) node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
    });
    return node;
}

/* Statische, vertrauenswürdige SVG-Strings (keine Nutzerdaten) */
const ICONS = {
    back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    chevron: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    clock: '<path d="M12 2a10 10 0 100 20 10 10 0 000-20zm0 2a8 8 0 110 16 8 8 0 010-16zm-.5 3v6l5.25 3.15.75-1.23-4.5-2.67V7z"/>',
    soundOn: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 010 7M18.5 6a8.5 8.5 0 010 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    soundOff: '<path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M17 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
};

export function icon(name) {
    let svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('focusable', 'false');
    svg.innerHTML = ICONS[name] || '';
    return svg;
}

/* Ersetzt den Inhalt eines Buttons durch ein Icon (z. B. Sound-Schalter) */
export function setIcon(node, name) {
    node.textContent = '';
    node.appendChild(icon(name));
}

/* ---------- Programmkarte (Menü) ---------- */

export function createProgramCard(program) {
    let totalSets = program.exercises.reduce(function (sum, ex) { return sum + ex.sets; }, 0);
    let meta = program.exercises.length + ' Übungen, ' + totalSets + (totalSets === 1 ? ' Satz' : ' Sätze');

    return el('a', { class: 'program-card', href: '#/workout/' + encodeURIComponent(program.id) }, [
        el('div', { class: 'program-card-top' }, [
            el('span', { class: 'program-title', text: program.title }),
            program.badge ? el('span', { class: 'badge', text: program.badge }) : null
        ]),
        el('p', { class: 'program-desc', text: program.description || '' }),
        el('div', { class: 'program-meta' }, [
            el('span', { text: meta }),
            icon('chevron')
        ])
    ]);
}

/* ---------- Pausenzeit-Auswahl ---------- */

export function createPauseSelector(config) {
    let options = config.options;
    let onChange = config.onChange;
    let buttons = [];

    let group = el('div', { class: 'segmented', role: 'radiogroup', 'aria-label': 'Pausenzeit' });

    options.forEach(function (seconds) {
        let btn = el('button', { type: 'button', role: 'radio', 'aria-checked': 'false', text: seconds + 's' });
        btn.dataset.seconds = String(seconds);
        btn.addEventListener('click', function () { onChange(seconds); });
        buttons.push(btn);
        group.appendChild(btn);
    });

    let label = el('div', { class: 'pause-picker-label' }, [
        (function () {
            let svg = icon('clock');
            return svg;
        })(),
        el('span', { text: 'Pausenzeit' })
    ]);

    let root = el('div', { class: 'pause-picker' }, [label, group]);

    function setValue(seconds) {
        buttons.forEach(function (btn) {
            btn.setAttribute('aria-checked', String(Number(btn.dataset.seconds) === seconds));
        });
    }

    setValue(config.value);
    return { element: root, setValue: setValue };
}

/* ---------- Bildershow (Übungsbild und Pausenrotation) ---------- */

export function createSlideshow(stage, captionNode) {
    let layers = Array.prototype.slice.call(stage.querySelectorAll('.stage-img'));
    let front = 0;
    let token = 0;
    let timer = null;
    let currentSrc = '';

    function setCaption(text) {
        if (!captionNode) return;
        captionNode.textContent = text || '';
        captionNode.hidden = !text;
    }

    function swap(item) {
        if (!item || item.src === currentSrc) {
            setCaption(item && item.caption);
            return;
        }
        let myToken = ++token;
        let incoming = layers[1 - front];
        let outgoing = layers[front];

        function reveal() {
            if (myToken !== token) return;
            incoming.classList.add('is-visible');
            outgoing.classList.remove('is-visible');
            front = 1 - front;
            currentSrc = item.src;
            setCaption(item.caption);
        }

        incoming.alt = item.alt || '';
        incoming.src = item.src;

        if (typeof incoming.decode === 'function') {
            incoming.decode().then(reveal, reveal);
        } else {
            incoming.onload = reveal;
            incoming.onerror = reveal;
        }
    }

    function stop() {
        if (timer) clearInterval(timer);
        timer = null;
    }

    return {
        /* Einzelbild ohne Rotation */
        showStatic: function (item) {
            stop();
            swap(item);
        },
        /* Rotation durch eine Liste, startet beim ersten Eintrag */
        startRotation: function (items, intervalMs) {
            stop();
            if (!items.length) return;
            let index = 0;
            items.forEach(function (item) {
                let preload = new Image();
                preload.src = item.src;
            });
            swap(items[0]);
            if (items.length < 2) return;
            timer = setInterval(function () {
                index = (index + 1) % items.length;
                swap(items[index]);
            }, intervalMs);
        },
        stop: stop
    };
}


/* ---------- Bestätigungs-Banner (ersetzt window.confirm) ---------- */

let openDialog = null;

/**
 * Zeigt einen Banner am unteren Bildschirmrand und gibt ein Promise<boolean> zurück.
 * true = bestätigt, false = abgebrochen (Button, Escape oder Tipp neben den Banner).
 */
export function confirmDialog(options) {
    if (openDialog) return openDialog;

    const config = Object.assign({
        title: 'Bist du sicher?',
        message: '',
        confirmLabel: 'Bestätigen',
        cancelLabel: 'Abbrechen',
        danger: false
    }, options);

    openDialog = new Promise((resolve) => {
        const previousFocus = document.activeElement;
        const app = document.querySelector('.app');

        const cancelBtn = el('button', { type: 'button', class: 'btn-secondary', text: config.cancelLabel });
        const confirmBtn = el('button', {
            type: 'button',
            class: 'btn-primary' + (config.danger ? ' is-danger' : ''),
            text: config.confirmLabel
        });

        const panel = el('div', {
            class: 'dialog frame',
            role: 'alertdialog',
            'aria-modal': 'true',
            'aria-labelledby': 'dialog-title',
            'aria-describedby': 'dialog-text'
        }, [
            el('h2', { id: 'dialog-title', text: config.title }),
            el('p', { id: 'dialog-text', text: config.message }),
            el('div', { class: 'dialog-actions' }, [cancelBtn, confirmBtn])
        ]);

        const backdrop = el('div', { class: 'dialog-backdrop' }, [panel]);

        function close(result) {
            document.removeEventListener('keydown', onKeydown, true);
            if (app) app.inert = false;
            backdrop.classList.add('is-closing');
            setTimeout(() => backdrop.remove(), 180);
            if (previousFocus && typeof previousFocus.focus === 'function') previousFocus.focus({ preventScroll: true });
            openDialog = null;
            resolve(result);
        }

        function onKeydown(event) {
            if (event.key === 'Escape') {
                event.preventDefault();
                close(false);
            } else if (event.key === 'Tab') {
                /* Fokus bleibt im Banner */
                const focusable = [cancelBtn, confirmBtn];
                const index = focusable.indexOf(document.activeElement);
                event.preventDefault();
                const next = event.shiftKey ? index - 1 : index + 1;
                focusable[(next + focusable.length) % focusable.length].focus();
            }
        }

        cancelBtn.addEventListener('click', () => close(false));
        confirmBtn.addEventListener('click', () => close(true));
        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) close(false);
        });
        document.addEventListener('keydown', onKeydown, true);

        if (app) app.inert = true;
        document.body.appendChild(backdrop);
        cancelBtn.focus({ preventScroll: true });
    });

    return openDialog;
}

/* ---------- Footer (auf allen Seiten gleich) ---------- */

/* Rechtstexte liegen in src/legal/. Neue Seite ergänzen: Eintrag hier hinzufügen. */
export const FOOTER_LINKS = [
    { label: 'Impressum', href: '/legal/impressum.html' },
    { label: 'Datenschutzerklärung', href: '/legal/datenschutz.html' },
    { label: 'AGB', href: '/legal/agb.html' }
];

export function renderFooter() {
    const slot = document.getElementById('app-footer');
    if (!slot) return;

    const nav = el('nav', { class: 'footer-links', 'aria-label': 'Rechtliches' },
        FOOTER_LINKS.map((link) => el('a', { href: link.href, text: link.label })));

    slot.textContent = '';
    slot.appendChild(nav);
    slot.appendChild(el('p', { class: 'footer-line', text: 'PUBSEC SPECIAL OPERATIONS, NEW ERIDU DIVISION' }));
}

/* ---------- 404: angeforderten Pfad anzeigen ---------- */

export function renderRequestedPath() {
    const slot = document.getElementById('error-path');
    if (slot) slot.textContent = location.pathname || '/';
}
