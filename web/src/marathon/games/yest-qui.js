// "Y'est qui ?" (world 10), from Panda's recordings: Cous asks who did it (the
// lamp, the merguez, his 8.6, his pizza). One of the two suspects is holding
// the evidence. SWIPE towards the culprit: Panda answers in his own voice,
// "y'est me !" when it is him, "hoho, y'est lui !" when it is the other one.

import { person, beerCan, rrect, circle, ellipse, vgrad, text, PAL } from '../art.js';
import { handOf } from './lighter.js';
import { sayClip } from '../../core/voice.js';

/** Tuning (seconds at speed 1). */
const TUNE = {
  ask: 1.35, // to answer one question (÷ speed^askCurve)
  askCurve: 0.5,
  rest: 0.42, // between two questions (÷ √speed)
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

const CRIMES = [
  { id: 'lamp', q: { en: 'Who broke the lamp?', fr: 'Qui qu’a cassé la lampe ?' } },
  { id: 'merguez', q: { en: 'Who ate the merguez?', fr: 'Qui qu’a mangé la merguez ?' } },
  { id: 'can', q: { en: 'Who drank my 8.6?', fr: 'Qui qu’a bu ma 8.6 ?' } },
  { id: 'pizza', q: { en: 'Who ate my pizza?', fr: 'Qui qu’a mangé ma pizza ?' } },
];

function evidence(c, id, x, y, s) {
  if (id === 'can') {
    beerCan(c, x, y, s * 0.9, 0.25);
  } else if (id === 'merguez') {
    c.save();
    c.translate(x, y);
    c.rotate(-0.5);
    rrect(c, -s * 0.55, -s * 0.13, s * 1.1, s * 0.26, s * 0.13);
    c.fillStyle = vgrad(c, -s * 0.13, s * 0.13, ['#c8602f', '#8c3517']);
    c.fill();
    c.strokeStyle = 'rgba(40,15,5,0.6)';
    c.lineWidth = 3;
    for (let i = -2; i <= 2; i++) {
      c.beginPath();
      c.moveTo(i * s * 0.18 - 3, -s * 0.09);
      c.lineTo(i * s * 0.18 + 3, s * 0.09);
      c.stroke();
    }
    c.restore();
  } else if (id === 'pizza') {
    c.save();
    c.translate(x, y);
    c.rotate(0.2);
    c.beginPath();
    c.moveTo(-s * 0.48, -s * 0.34);
    c.quadraticCurveTo(0, -s * 0.56, s * 0.48, -s * 0.34);
    c.lineTo(0, s * 0.56);
    c.closePath();
    c.fillStyle = '#f2b84b';
    c.fill();
    c.strokeStyle = '#c47a2c';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(-s * 0.48, -s * 0.34);
    c.quadraticCurveTo(0, -s * 0.56, s * 0.48, -s * 0.34);
    c.stroke();
    for (const [a, b] of [[-0.16, -0.18], [0.16, -0.14], [0, 0.12]]) circle(c, a * s, b * s, s * 0.09, '#c83a2c');
    c.restore();
  } else {
    // A table lamp with a broken, crooked shade
    c.save();
    c.translate(x, y);
    c.rotate(0.18);
    c.fillStyle = '#6b4a2e';
    c.fillRect(-s * 0.05, -s * 0.12, s * 0.1, s * 0.5);
    ellipse(c, 0, s * 0.42, s * 0.28, s * 0.08, '#4a321e');
    c.rotate(0.4);
    c.beginPath();
    c.moveTo(-s * 0.2, -s * 0.5);
    c.lineTo(s * 0.2, -s * 0.5);
    c.lineTo(s * 0.42, -s * 0.08);
    c.lineTo(s * 0.12, -s * 0.2);
    c.lineTo(-s * 0.06, -s * 0.03);
    c.lineTo(-s * 0.42, -s * 0.08);
    c.closePath();
    c.fillStyle = '#ffd98a';
    c.fill();
    c.restore();
  }
}

export default {
  id: 'yest-qui',
  world: 'w10',
  input: 'swipe',
  base: 5.5,
  min: 3.4,
  survive: false,
  verb: { en: 'WHO DID IT?', fr: 'Y’EST QUI ?' },
  title: { en: 'Who was it?', fr: 'Y’est qui ?' },
  howto: {
    en: 'Cous wants the culprit. Swipe towards the one holding the evidence!',
    fr: 'Cous veut eul’ coupable. Glisse vers celui qui tient la preuve !',
  },
  winLine: { en: 'Case closed!', fr: 'Affaire classée !' },
  rival: ['cous', 'romain'],
  rivalLine: { en: 'I’ll get you next time…', fr: 'J’t’aurai la prochaine fois…' },
  loseLine: { en: 'Hoho… it wasn’t him.', fr: 'Hoho… y’avait erreur.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const feetY = H * 0.86;
    const SIZE = 236;
    const other = g.hero !== 'panda' && g.hero !== 'cous' ? g.hero : g.friend(['panda', 'cous']);
    const cous = 'cous';
    const pandaLeft = g.random() < 0.5;
    const who = { left: pandaLeft ? 'panda' : other, right: pandaLeft ? other : 'panda' };
    const xOf = { left: 92, right: 308 };
    const rounds = sp < 1.4 ? 2 : 3;
    const ask = TUNE.ask / sp ** TUNE.askCurve;
    const rest = TUNE.rest / Math.sqrt(sp);
    const deck = [...CRIMES];
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(g.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    const s = { t: 0, round: 0, phase: 'rest', pt: rest * 0.6, side: 'left', crime: deck[0], end: null, endT: 0, point: 0, answered: null };

    function nextQuestion() {
      s.phase = 'ask';
      s.pt = 0;
      s.side = g.random() < 0.5 ? 'left' : 'right';
      s.crime = deck[s.round % deck.length];
      s.answered = null;
      g.sfx.tick();
      g.say(W / 2, H * 0.3, g.tr(s.crime.q), ask);
    }

    function wrong() {
      s.end = 'wrong';
      s.endT = 0;
      g.sfx.bad();
      g.fx.shake(10);
      g.fx.text(W / 2, H * 0.44, g.tr({ en: 'WRONG!', fr: 'RATÉ !' }), { size: 40, color: PAL.hibiscus });
      g.lose();
    }

    function right() {
      const culprit = who[s.side];
      const isPanda = culprit === 'panda';
      s.answered = s.side;
      s.point = 1;
      s.phase = 'rest';
      s.pt = 0;
      s.round++;
      // His voice, at once: the bubble below then stays silent
      sayClip(isPanda ? 'me' : 'lui');
      g.sfx.good();
      g.fx.burst(xOf[s.side], feetY - SIZE * 0.72, { kind: 'spark', n: 12, colors: ['#ffd166', '#ffffff'] });
      const pandaX = xOf[pandaLeft ? 'left' : 'right'];
      g.say(pandaX, feetY - SIZE * 1.02, isPanda ? g.tr({ en: 'Hoho, it’s me!', fr: 'Hoho, y’est me !' }) : g.tr({ en: 'Hoho, it’s him!', fr: 'Hoho, y’est lui !' }), 0.9);
      if (s.round >= rounds) {
        s.end = 'won';
        s.endT = 0;
        g.fx.burst(W / 2, H * 0.4, { kind: 'confetti', n: 26 });
        g.win();
      }
    }

    function drawGarage(c) {
      c.fillStyle = vgrad(c, 0, feetY, ['#3b3f52', '#5c5a66']);
      c.fillRect(0, 0, W, feetY);
      // Corrugated garage door
      rrect(c, 44, 96, W - 88, feetY - 190, 8);
      c.fillStyle = '#8c8f9c';
      c.fill();
      c.fillStyle = 'rgba(30,30,40,0.2)';
      for (let y = 112; y < feetY - 100; y += 22) c.fillRect(44, y, W - 88, 4);
      // A bare bulb
      c.strokeStyle = '#1c1c24';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(W / 2, 0);
      c.lineTo(W / 2, 74);
      c.stroke();
      const glow = c.createRadialGradient(W / 2, 84, 4, W / 2, 84, 220);
      glow.addColorStop(0, 'rgba(255,232,170,0.55)');
      glow.addColorStop(1, 'rgba(255,232,170,0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, W, H * 0.6);
      circle(c, W / 2, 84, 11, '#fff3c4');
      c.fillStyle = vgrad(c, feetY - 60, H, ['#6d6a72', '#4b4951']);
      c.fillRect(0, feetY - 60, W, H - feetY + 60);
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        s.point = Math.max(0, s.point - dt * 2.5);
        if (s.end) return;
        if (g.done) {
          s.end = 'late';
          s.endT = 0;
          g.sfx.bad();
          g.say(W / 2, H * 0.3, g.tr({ en: 'So? Who was it?', fr: 'Alors ? Y’est qui ?' }), 1.4);
          return;
        }
        s.pt += dt;
        if (s.phase === 'rest' && s.pt >= rest) nextQuestion();
        else if (s.phase === 'ask' && s.pt >= ask) {
          s.end = 'late';
          s.endT = 0;
          g.sfx.bad();
          g.say(W / 2, H * 0.3, g.tr({ en: 'Too slow!', fr: 'Trop lent !' }), 1.2);
          g.lose();
        }
      },
      swipe(dir) {
        if (s.end || s.phase !== 'ask' || (dir !== 'left' && dir !== 'right')) return;
        if (dir === s.side) right();
        else wrong();
      },
      draw(c) {
        drawGarage(c);
        person(c, cous, W / 2, H * 0.64, 190, s.end === 'wrong' ? 'sad' : 'point', s.t * 0.3, {});
        for (const side of ['left', 'right']) {
          const id = who[side];
          const guilty = s.phase === 'ask' && s.side === side;
          const pointing = id === 'panda' && s.point > 0;
          const pose = s.end === 'won' ? 'cheer' : s.end ? 'sad' : pointing ? 'point' : 'idle';
          const flip = side === 'right';
          const hat = id === g.hero ? g.hat : 'none';
          person(c, id, xOf[side], feetY, SIZE, pose, s.t + (side === 'left' ? 0 : 1.3), { flip, hat });
          if (guilty && !s.end) {
            const [hx, hy] = handOf(id, xOf[side], feetY, SIZE, 'idle', s.t + (side === 'left' ? 0 : 1.3), !flip);
            const pop = 1 - (1 - clamp(s.pt / 0.12)) ** 3;
            const pulse = 1 + Math.sin(s.t * 12) * 0.08;
            circle(c, hx, hy - 6, 42 * pop * pulse, 'rgba(255,214,102,0.34)');
            evidence(c, s.crime.id, hx, hy - 6, 60 * pop);
            text(c, '!', xOf[side], feetY - SIZE * 1.08, { size: 32, color: PAL.hibiscus, stroke: '#ffffff' });
          }
        }
        if (s.phase === 'ask' && !s.end) {
          const k = 1 - clamp(s.pt / ask);
          rrect(c, W / 2 - 60, H * 0.68, 120 * k, 8, 4);
          c.fillStyle = k < 0.35 ? PAL.hibiscus : PAL.mango;
          c.fill();
        }
      },
      bot() {
        if (s.end || s.phase !== 'ask' || s.pt < 0.05) return null;
        return { swipe: s.side };
      },
    };
  },
};
