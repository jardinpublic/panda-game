// "Eul' rap du Panda" (world 10): a block party at the foot of the towers, old
// school French rap. Panda has the mic and raps his own recording, "y'est pas
// Louis, y'est lui"; then it is on you: TAP on the beat, three times, when each
// QUOI reaches the ring. Every good tap plays one of his real "quoi". Off the
// beat and the crowd boos.

import { person, rrect, circle, ellipse, vgrad, text, PAL } from '../art.js';
import { sayClip } from '../../core/voice.js';

/** Tuning (seconds at speed 1). */
const TUNE = {
  beat: 60 / 94, // the song's tempo (÷ speed^beatCurve)
  beatCurve: 0.45,
  start: 0.25, // his line starts
  lead: 1.45, // the first QUOI at least this long after his line starts
  window: 0.17, // how far off the beat a tap still counts
  early: 0.42, // a tap this long before a QUOI is a miss; earlier taps are ignored
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export default {
  id: 'rap-panda',
  world: 'w10',
  input: 'tap',
  base: 4.6,
  min: 3.4,
  survive: false,
  verb: { en: 'ON THE BEAT!', fr: 'EN RYTHME !' },
  title: { en: 'Panda’s rap', fr: 'Eul’ rap du Panda' },
  howto: {
    en: 'Panda raps. Tap on the beat when each QUOI reaches the ring, three times!',
    fr: 'Panda rappe. Touche en rythme quand chaque QUOI arrive dans eul’ rond, trois fois !',
  },
  winLine: { en: 'Y’est l’Panda, quoi!', fr: 'Y’est l’Panda, quoi !' },
  rival: ['cous', 'romain'],
  rivalLine: { en: 'He’s got flow, the rascal…', fr: 'Il a du flow, eul’ bougre…' },
  loseLine: { en: 'Hoho… off the beat.', fr: 'Hoho… à côté d’eul’ beat.' },
  create(g) {
    const { W, H } = g;
    const beat = TUNE.beat / g.speed ** TUNE.beatCurve;
    const feetY = H * 0.86;
    const ringX = 92;
    const laneY = H * 0.24;
    const px = 150 / beat; // how fast a QUOI slides, per second
    const first = TUNE.start + Math.max(3 * beat, TUNE.lead);
    const notes = [0, 1, 2].map((i) => ({ at: first + i * beat, hit: 0, i }));
    const dj = g.hero !== 'panda' ? g.hero : g.friend(['panda']);
    const s = { t: 0, said: false, step: -1, ring: 0, pump: 0, end: null, endT: 0, next: 0 };

    function fail(str) {
      s.end = 'miss';
      s.endT = 0;
      g.sfx.bad();
      g.fx.shake(8);
      g.fx.text(W / 2, laneY + 66, str, { size: 34, color: PAL.hibiscus });
      g.lose();
    }

    function drawBlock(c) {
      c.fillStyle = vgrad(c, 0, feetY, ['#1c2348', '#4a3a6a', '#c8704a']);
      c.fillRect(0, 0, W, feetY);
      // The towers
      for (const [x, w, top] of [[-10, 124, 200], [118, 104, 130], [226, 96, 230], [326, 90, 170]]) {
        c.fillStyle = '#2a2c4a';
        c.fillRect(x, top, w, feetY - top);
        for (let wy = top + 14; wy < feetY - 120; wy += 30) {
          for (let wx = x + 10; wx < x + w - 14; wx += 24) {
            const lit = Math.sin(wx * 3.1 + wy * 1.7) > 0.05;
            c.fillStyle = lit ? 'rgba(255,214,110,0.8)' : 'rgba(10,12,30,0.7)';
            c.fillRect(wx, wy, 12, 16);
          }
        }
      }
      // A concrete wall and the pavement
      c.fillStyle = vgrad(c, feetY - 150, feetY - 40, ['#8d8a94', '#6f6c78']);
      c.fillRect(0, feetY - 150, W, 110);
      c.strokeStyle = 'rgba(30,28,40,0.3)';
      c.lineWidth = 2;
      for (let x = 0; x < W; x += 66) {
        c.beginPath();
        c.moveTo(x, feetY - 150);
        c.lineTo(x, feetY - 40);
        c.stroke();
      }
      c.fillStyle = vgrad(c, feetY - 40, H, ['#57555f', '#3b3a43']);
      c.fillRect(0, feetY - 40, W, H - feetY + 40);
    }

    /** A big boombox on the ground, its speakers pumping on the beat. */
    function drawBoombox(c, x, y) {
      const p = 1 + s.pump * 0.12;
      rrect(c, x - 74, y - 72, 148, 76, 10);
      c.fillStyle = vgrad(c, y - 72, y, ['#3a3b45', '#1f2027']);
      c.fill();
      c.strokeStyle = '#8a8c98';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(x - 46, y - 72);
      c.quadraticCurveTo(x, y - 100, x + 46, y - 72);
      c.stroke();
      for (const side of [-1, 1]) {
        circle(c, x + side * 44, y - 32, 26 * p, '#0f1016');
        circle(c, x + side * 44, y - 32, 16 * p, '#4a4c58');
        circle(c, x + side * 44, y - 32, 6, '#c8ccd8');
      }
      rrect(c, x - 14, y - 56, 28, 22, 3);
      c.fillStyle = '#ffd166';
      c.fill();
    }

    /** The DJ's two turntables. */
    function drawDecks(c, x, y) {
      rrect(c, x - 74, y - 14, 148, 30, 6);
      c.fillStyle = '#2a2b33';
      c.fill();
      for (const side of [-1, 1]) {
        ellipse(c, x + side * 36, y - 14, 32, 10, '#101116');
        const a = s.t * 5 * side;
        ellipse(c, x + side * 36 + Math.cos(a) * 12, y - 14 + Math.sin(a) * 3, 4, 2, PAL.mango);
      }
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        s.ring = Math.max(0, s.ring - dt * 5);
        s.pump = Math.max(0, s.pump - dt * 6);
        if (!s.said && s.t >= TUNE.start) {
          s.said = true;
          sayClip('louis');
          g.say(150, feetY - 262, g.tr({ en: '♪ It’s not Louis, it’s him… ♪', fr: '♪ Y’est pas Louis, y’est lui… ♪' }), Math.min(1.5, first - TUNE.start));
        }
        // The beat: kick on the beats, hats in between
        const step = Math.floor((s.t - first + 16 * beat) / (beat / 2));
        if (step !== s.step && !g.done) {
          s.step = step;
          if (step % 2 === 0) {
            s.pump = 1;
            if (step % 4 === 0) g.sfx.pop();
            else g.sfx.click();
          } else g.sfx.tick();
        }
        if (g.done) {
          if (!s.end) {
            s.end = 'miss';
            g.sfx.bad();
          }
          return;
        }
        const note = notes[s.next];
        if (note && s.t > note.at + TUNE.window) fail(g.tr({ en: 'TOO LATE!', fr: 'TROP TARD !' }));
      },
      press() {
        if (s.end) return;
        const note = notes[s.next];
        if (!note) return;
        const off = s.t - note.at;
        if (Math.abs(off) <= TUNE.window) {
          note.hit = s.t;
          s.next++;
          s.ring = 1;
          sayClip(`quoi${note.i + 1}`);
          g.sfx.coin();
          g.fx.text(ringX + 40, laneY - 46, 'QUOI !', { size: 26 + note.i * 5, color: PAL.mango });
          g.fx.burst(ringX, laneY, { kind: 'spark', n: 10, colors: ['#ffd166', '#ffffff'] });
          if (s.next >= notes.length) {
            s.end = 'won';
            s.endT = 0;
            g.fx.burst(W / 2, H * 0.42, { kind: 'confetti', n: 30 });
            g.sfx.good();
            g.win();
          }
        } else if (off > -TUNE.early) {
          fail(g.tr({ en: 'OFF BEAT!', fr: 'À CÔTÉ !' }));
        } else g.sfx.tick();
      },
      draw(c) {
        drawBlock(c);
        drawBoombox(c, 318, feetY + 24);
        // The DJ at the decks, nodding
        person(c, dj, 300, feetY - 18, 176, s.end === 'won' ? 'cheer' : s.end ? 'sad' : 'idle', s.t, { flip: true, hat: dj === g.hero ? g.hat : 'none' });
        drawDecks(c, 300, feetY - 48);
        // Panda on the mic
        const bounce = s.pump * 8;
        const P = 262;
        person(c, 'panda', 124, feetY + 12 - bounce, P, s.end === 'won' ? 'cheer' : s.end ? 'sad' : 'point', s.end ? s.t : 0.35, { hat: g.hero === 'panda' ? g.hat : 'none' });
        // The mic on its stand, at his mouth
        const standX = 206;
        const mouthY = feetY + 12 - P * 0.2 - P * 0.27 - P * 0.55 * 0.2 - bounce;
        c.save();
        c.lineCap = 'round';
        c.strokeStyle = '#23232c';
        c.lineWidth = 6;
        c.beginPath();
        c.moveTo(standX, feetY + 12);
        c.lineTo(standX, mouthY + 34);
        c.lineTo(166, mouthY + 6);
        c.stroke();
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(standX - 24, feetY + 16);
        c.lineTo(standX, feetY + 8);
        c.lineTo(standX + 24, feetY + 16);
        c.stroke();
        c.restore();
        circle(c, 162, mouthY + 3, 11, '#a9adba');
        circle(c, 159, mouthY, 3.5, 'rgba(255,255,255,0.7)');
        // The lane
        rrect(c, 22, laneY - 34, W - 44, 68, 34);
        c.fillStyle = 'rgba(15,12,35,0.62)';
        c.fill();
        for (let i = 0; i < 8; i++) {
          const n = (s.t - first) / beat;
          const x = ringX + (Math.ceil(n) + i - n) * 150;
          if (x < W - 24) circle(c, x, laneY, 2.5, 'rgba(255,255,255,0.32)');
        }
        // The ring
        const r = 31 + s.ring * 9;
        c.strokeStyle = s.ring > 0 ? PAL.mango : '#ffffff';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(ringX, laneY, r, 0, Math.PI * 2);
        c.stroke();
        // The QUOIs sliding in
        for (const n of notes) {
          if (n.hit) continue;
          const x = ringX + (n.at - s.t) * px;
          if (x > W - 10 || x < -30) continue;
          const close = Math.abs(n.at - s.t) <= TUNE.window;
          circle(c, x, laneY, 26, close ? PAL.palm : PAL.hibiscus);
          text(c, 'QUOI', x, laneY + 1, { size: 15, color: '#ffffff', shadow: false, max: 44 });
        }
      },
      bot() {
        if (s.end) return null;
        const note = notes[s.next];
        return note && s.t >= note.at - 0.012 ? { press: [W / 2, H / 2] } : null;
      },
    };
  },
};
