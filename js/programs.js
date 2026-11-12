/* ==========================================================================
   programs.js - Trainingspläne

   Neues Workout ergänzen: unten einen weiteren registerProgram({...})-Block
   anfügen. Menü, Fortschritt und Timer übernehmen es automatisch.

   Übungstypen:
   - type: 'reps'  Sätze mit Wiederholungen, Pause nach jedem Satz
   - type: 'hold'  Halteübung mit Countdown (holdSeconds), danach Pause

   Pflichtfelder je Programm: id, title, exercises
   Pflichtfelder je Übung:    name, type, image
   ========================================================================== */

const IMG = '/images/exercises/';

export const programs = [];

/* Bilder der Pausen-Bildershow (Rotation nach dem Vorschaubild der nächsten Übung) */
export const pauseImages = [
    { src: IMG + 'pause-1.webp', alt: 'Recovery-Pause 1' },
    { src: IMG + 'pause-2.webp', alt: 'Recovery-Pause 2' },
    { src: IMG + 'pause-3.webp', alt: 'Recovery-Pause 3' }
];

export function registerProgram(program) {
    if (!program || !program.id || !program.title || !Array.isArray(program.exercises) || !program.exercises.length) {
        console.warn('PubSec: Programm ungültig und übersprungen', program);
        return;
    }
    if (programs.some((p) => p.id === program.id)) {
        console.warn('PubSec: Programm-ID existiert bereits:', program.id);
        return;
    }

    program.exercises = program.exercises.map((ex) => {
        const isHold = ex.type === 'hold';
        return {
            name: ex.name,
            type: isHold ? 'hold' : 'reps',
            target: ex.target || '',
            sets: ex.sets || (isHold ? 1 : 3),
            holdSeconds: isHold ? (ex.holdSeconds || 20) : 0,
            allowOptional: Boolean(ex.allowOptional),
            image: ex.image
        };
    });

    programs.push(program);
}

export function getProgram(id) {
    return programs.find((p) => p.id === id) || null;
}

/* ---------- Programm 1: Oberkörper und Core ---------- */
registerProgram({
    id: 'pubsec-calisthenics',
    title: 'PubSec Calisthenics Drive',
    description: 'Intensives Bodyweight-Training für Oberkörper und Core.',
    badge: 'MAIN OPERATION',
    exercises: [
        { name: 'Klimmzüge', target: '6 - 10 Wiederholungen', type: 'reps', sets: 3, allowOptional: true, image: IMG + 'klimmzuege.webp' },
        { name: 'Dips', target: '8 - 12 Wiederholungen', type: 'reps', sets: 3, allowOptional: true, image: IMG + 'dips.webp' },
        { name: 'Inverted Rows', target: '10 - 12 Wiederholungen', type: 'reps', sets: 3, allowOptional: true, image: IMG + 'inverted-rows.webp' },
        { name: 'Liegestütze', target: '10 - 15 Wiederholungen', type: 'reps', sets: 3, allowOptional: true, image: IMG + 'liegestuetze.webp' },
        { name: 'Beinheben im Hang', target: '10 - 15 Wiederholungen', type: 'reps', sets: 3, allowOptional: true, image: IMG + 'beinheben-im-hang.webp' }
    ]
});

/* ---------- Programm 2: Core und Halteprotokoll ---------- */
registerProgram({
    id: 'pubsec-core-hold',
    title: 'PubSec Core & Hold Protocol',
    description: 'Fokus auf statische Haltekraft und schnelle Intervalle.',
    badge: 'HOLD PROTOCOL',
    exercises: [
        { name: 'Beine halten (statisch)', target: '20 Sekunden halten', type: 'hold', holdSeconds: 20, sets: 1, image: IMG + 'leg-hold.webp' },
        { name: 'Knie zur Brust', target: '12 Wiederholungen', type: 'reps', sets: 1, image: IMG + 'knee-to-chest.webp' },
        { name: 'Unterarmstütz (Plank)', target: '20 Sekunden halten', type: 'hold', holdSeconds: 20, sets: 1, image: IMG + 'plank.webp' },
        { name: 'Rumpf-Aufrollen (Roll-ups)', target: '12 Wiederholungen', type: 'reps', sets: 1, image: IMG + 'roll-ups.webp' },
        { name: 'Plank zu Liegestütz', target: '12 Wiederholungen', type: 'reps', sets: 1, image: IMG + 'plank-to-press-up.webp' },
        { name: 'Scherenbewegungen (Scissors)', target: '12 Wiederholungen', type: 'reps', sets: 1, image: IMG + 'scissors.webp' },
        { name: 'Beinheben (statisch gehalten)', target: '20 Sekunden halten', type: 'hold', holdSeconds: 20, sets: 1, image: IMG + 'leg-raises.webp' },
        { name: 'Unterarmstütz (Plank)', target: '20 Sekunden halten', type: 'hold', holdSeconds: 20, sets: 1, image: IMG + 'plank.webp' }
    ]
});
