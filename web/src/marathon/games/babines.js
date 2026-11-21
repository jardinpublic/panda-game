// "Les babines d'Panda" (world 1), from his recording of the lip noise he does
// when he does not care: Romain and a colleague throw work at him in speech
// bubbles, from both sides. SWIPE towards a bubble to send it back with a good
// flap of the lips. One bubble reaches him and he has to get to work. Panda
// wins by not caring until the end.

import { person, head, rrect, circle, ellipse, vgrad, text, shadowed, PAL } from '../art.js';
import { sayClip } from '../../core/voice.js';

/** Tuning (units and seconds at speed 1). */
const TUNE = {
  speed: 150, // a bubble's speed (× speed^speedCurve)
  speedCurve: 0.72,
  first: 0.4,
  gap: [0.8, 0.28], // between two bubbles: min, random range (÷ speed^gapCurve)
  gapCurve: 0.8,
  head: 72, // a bubble this close to Panda's middle has reached him
};

const WORK = [
  { en: 'The file!', fr: 'Eul’ dossier !' },
  { en: 'Meeting!', fr: 'La réunion !' },
  { en: 'The report!', fr: 'Eul’ compte-rendu !' },
  { en: 'Seen my mail?', fr: 'T’as vu eul’ mail ?' },
  { en: 'Got to work!', fr: 'Faut bosser !' },
  { en: 'The budget!', fr: 'Eul’ budget !' },
];

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export default {
  id: 'babines',
  world: 'w01',
  input: 'swipe',
  base: 5,
  min: 3.2,
  survive: true,
  verb: { en: 'DON’T CARE!', fr: 'M’EN FOUS !' },
  title: { en: 'Panda’s lips', fr: 'Les babines d’Panda' },
  howto: {
    en: 'They keep giving Panda work. Swipe towards each bubble to send it back!',
    fr: 'On veut faire bosser Panda. Glisse vers chaque bulle pour la renvoyer !',
  },
  winLine: { en: 'Not a thing done!', fr: 'Rien foutu d’la journée !' },
  rival: ['romain', 'greg'],
  rivalLine: { en: 'Well yes, you’ve got to work…', fr: 'Bah oui, faut bosser…' },
  loseLine: { en: 'Hoho… back to work.', fr: 'Hoho… au boulot.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const feetY = H * 0.86;
    const laneY = H * 0.47;
    const midX = W / 2;
    const left = g.cast('romain', 'greg');
    const right = g.cast('greg', 'victor', 'romain') === left ? g.friend([left, 'panda']) : g.cast('greg', 'victor', 'romain');
    const v = TUNE.speed * sp ** TUNE.speedCurve;
    const watcher = g.hero !== 'panda' && g.hero !== left && g.hero !== right ? g.hero : null;
    const s = { t: 0, bubbles: [], next: TUNE.first / Math.sqrt(sp), lips: 0, end: null, endT: 0, word: Math.floor(g.random() * WORK.length), lastSide: 0 };

    function spawn() {
      let side = g.random() < 0.5 ? -1 : 1;
      if (side === s.lastSide && g.random() < 0.35) side = -side;
      s.lastSide = side;
      s.word = (s.word + 1 + Math.floor(g.random() * 2)) % WORK.length;
      s.bubbles.push({ side, x: midX + side * 196, y: laneY + (g.random() - 0.5) * 70, str: g.tr(WORK[s.word]), back: 0, rot: 0 });
      g.sfx.tick();
    }

    function drawBubble(c, b) {
      const a = b.back ? clamp(1 - b.back * 2.4) : 1;
      if (a <= 0) return;
      c.save();
      c.globalAlpha *= a;
      c.translate(b.x, b.y);
      c.rotate(b.rot);
      const w = Math.max(88, b.str.length * 9.6 + 22);
      const close = !b.back && Math.abs(b.x - midX) < TUNE.head + 60;
      shadowed(c, () => {
        rrect(c, -w / 2, -21, w, 42, 18);
        c.fillStyle = close ? '#ffd0dc' : '#ffffff';
        c.fill();
      }, 8, 3);
      c.fillStyle = close ? '#ffd0dc' : '#ffffff';
      c.beginPath();
      c.moveTo(b.side * (w / 2 - 6), -8);
      c.lineTo(b.side * (w / 2 + 12), 2);
      c.lineTo(b.side * (w / 2 - 6), 10);
      c.closePath();
      c.fill();
      text(c, b.str, 0, 1, { size: 16, color: PAL.ink, shadow: false, max: w - 12 });
      c.restore();
    }

    function drawOffice(c) {
      c.fillStyle = vgrad(c, 0, feetY, ['#f6efe3', '#e6d8c0']);
      c.fillRect(0, 0, W, feetY);
      // A wall calendar and a clock stuck at 11:29
      rrect(c, 48, 104, 76, 84, 6);
      c.fillStyle = '#ffffff';
      c.fill();
      c.fillStyle = PAL.coral;
      c.fillRect(48, 104, 76, 18);
      text(c, '11', 86, 156, { size: 32, color: PAL.ink, shadow: false });
      circle(c, 314, 148, 38, '#ffffff');
      circle(c, 314, 148, 3, PAL.ink);
      c.strokeStyle = PAL.ink;
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(314, 148);
      c.lineTo(305, 126);
      c.moveTo(314, 148);
      c.lineTo(312, 178);
      c.stroke();
      c.fillStyle = vgrad(c, feetY - 40, H, ['#c9b596', '#a68f70']);
      c.fillRect(0, feetY - 40, W, H - feetY + 40);
    }

    /** Panda's big flapping lips, over his face. */
    function drawLips(c, x, y, w) {
      if (s.lips <= 0) return;
      const flap = Math.abs(Math.sin(s.t * 46));
      const open = 3 + flap * 10 * s.lips;
      ellipse(c, x, y - open * 0.75, w * 0.32, 5 + open * 0.3, '#d95b6a');
      ellipse(c, x, y + open * 0.75, w * 0.34, 5 + open * 0.34, '#c9485a');
      for (let i = 0; i < 3; i++) {
        const a = s.t * 9 + i * 2.1;
        circle(c, x + Math.cos(a) * (w * 0.5 + (i * 7)), y + Math.sin(a) * 12, 2.4, 'rgba(120,200,255,0.9)');
      }
      text(c, 'BRRRR', x, y - 92, { size: 22 + flap * 3, color: PAL.hibiscus, stroke: '#ffffff' });
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        s.lips = Math.max(0, s.lips - dt * 2.6);
        for (const b of s.bubbles) {
          if (!b.back) continue;
          b.back += dt;
          b.x += b.side * 620 * dt;
          b.y -= 130 * dt;
          b.rot += b.side * dt * 5;
        }
        s.bubbles = s.bubbles.filter((b) => !b.back || b.back < 0.45);
        if (g.done) {
          if (g.won && !s.end) {
            s.end = 'free';
            s.endT = 0;
            g.sfx.good();
            g.fx.burst(midX, H * 0.4, { kind: 'confetti', n: 26 });
          }
          return;
        }
        s.next -= dt;
        if (s.next <= 0 && g.left > 0.5) {
          spawn();
          s.next = (TUNE.gap[0] + g.random() * TUNE.gap[1]) / sp ** TUNE.gapCurve;
        }
        for (const b of s.bubbles) {
          if (b.back) continue;
          b.x -= b.side * v * dt;
          if (Math.abs(b.x - midX) <= TUNE.head) {
            s.end = 'work';
            s.endT = 0;
            g.sfx.bad();
            g.fx.shake(10);
            g.fx.text(midX, H * 0.34, g.tr({ en: 'BACK TO WORK!', fr: 'AU BOULOT !' }), { size: 34, color: PAL.hibiscus });
            g.lose();
            return;
          }
        }
      },
      swipe(dir) {
        if (s.end || (dir !== 'left' && dir !== 'right')) return;
        const side = dir === 'left' ? -1 : 1;
        const b = s.bubbles.filter((x) => !x.back && x.side === side).sort((p, q) => Math.abs(p.x - midX) - Math.abs(q.x - midX))[0];
        s.lips = 1;
        sayClip('babine');
        if (!b) {
          g.sfx.tick();
          return;
        }
        b.back = 0.001;
        g.sfx.whoosh();
        g.fx.burst(b.x, b.y, { kind: 'drop', n: 7, colors: ['#9fdcff', '#ffffff'] });
      },
      draw(c) {
        drawOffice(c);
        person(c, left, 56, feetY - 26, 200, s.end === 'free' ? 'sad' : 'point', s.t * 0.3);
        person(c, right, 344, feetY - 26, 200, s.end === 'free' ? 'sad' : 'point', s.t * 0.3 + 1, { flip: true });
        if (watcher) person(c, watcher, midX + 112, H * 0.58, 104, 'cheer', s.t, { hat: g.hat });
        const PANDA = 300;
        const pose = s.end === 'work' ? 'sad' : s.end === 'free' ? 'cheer' : 'idle';
        person(c, 'panda', midX, feetY + 8, PANDA, pose, s.t, { hat: g.hero === 'panda' ? g.hat : 'none' });
        // His mouth: chin level of the person() head
        drawLips(c, midX, feetY + 8 - PANDA * 0.2 - PANDA * 0.27 - PANDA * 0.55 * 0.38 + PANDA * 0.55 * 0.2, PANDA * 0.3);
        for (const b of s.bubbles) drawBubble(c, b);
      },
      bot() {
        if (s.end) return null;
        const b = s.bubbles.filter((x) => !x.back).sort((p, q) => Math.abs(p.x - midX) - Math.abs(q.x - midX))[0];
        return b ? { swipe: b.side < 0 ? 'left' : 'right' } : null;
      },
    };
  },
};
