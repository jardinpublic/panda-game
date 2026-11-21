// "Ma voiture y'est pas un bar" (world 10), from Panda's own recording: Panda
// drives, Babar sits in the back and pulls drinks out of everywhere (the glove
// box, under the seats, the rear shelf). TAP each drink before his hand reaches
// it. If he opens one, the bagnole turns into a real bar: neon, disco ball and
// all. Hold out until the end and Babar sulks. Panda's line is the recording,
// played by core/voice.js when the bubble shows.

import { person, beerCan, rrect, circle, ellipse, vgrad, text, PAL } from '../art.js';

/** Tuning (seconds at speed 1). */
const TUNE = {
  first: 0.55, // the first drink comes out
  gap: [0.78, 0.26], // between two drinks: min, random range (÷ speed^gapCurve)
  gapCurve: 0.85,
  reach: 1.0, // Babar's hand reaches the drink (÷ speed^reachCurve)
  reachCurve: 0.62,
  touch: 56, // tap radius around a drink
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const easeOut = (k) => 1 - (1 - k) ** 3;

/** A generic bottle of rum, centred on (x, y), h tall. */
function bottle(c, x, y, h, col, rot = 0) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  const w = h * 0.34;
  rrect(c, -w / 2, -h * 0.16, w, h * 0.66, w * 0.28);
  c.fillStyle = vgrad(c, -h * 0.16, h * 0.5, [col, '#2a1a12']);
  c.fill();
  rrect(c, -w * 0.2, -h * 0.5, w * 0.4, h * 0.38, w * 0.1);
  c.fillStyle = col;
  c.fill();
  rrect(c, -w * 0.25, -h * 0.55, w * 0.5, h * 0.1, 2);
  c.fillStyle = '#e9d7b9';
  c.fill();
  rrect(c, -w * 0.42, h * 0.02, w * 0.84, h * 0.26, 3);
  c.fillStyle = '#fff3d6';
  c.fill();
  c.restore();
}

export default {
  id: 'pas-un-bar',
  world: 'w10',
  input: 'tap',
  base: 5,
  min: 3.2,
  survive: true,
  verb: { en: 'CONFISCATE!', fr: 'CONFISQUE !' },
  title: { en: 'My car isn’t a bar', fr: 'Ma voiture y’est pas un bar' },
  howto: {
    en: 'Babar pulls drinks out everywhere in Panda’s car. Tap each one before he grabs it!',
    fr: 'Babar sort à boire d’partout dans la bagnole d’Panda. Touche chaque bouteille avant qu’il la chope !',
  },
  winLine: { en: 'Dry as a desert!', fr: 'Sec comme eul’ désert !' },
  rival: ['babar', 'mamar'],
  rivalLine: { en: 'Not even a little one for the road?', fr: 'Même pas un p’tit pour la route ?' },
  loseLine: { en: 'Hoho… it smells like a bar in here.', fr: 'Hoho… ça sent eul’ bistrot là-d’dans.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const roof = H * 0.3;
    const floor = H * 0.7;
    const seatY = floor - 34;
    const PANDA = 200;
    const BABAR = 214;
    const pandaX = 268;
    const babarX = 112;
    const shoulder = [babarX + 26, seatY - BABAR * 0.42];
    const spots = [
      { x: 358, y: floor - 92 }, // the glove box
      { x: 200, y: floor - 16 }, // under the front seat
      { x: 50, y: floor - 16 }, // under the back seat
      { x: 186, y: roof + 66 }, // the sun visor
      { x: 34, y: roof + 112 }, // the rear shelf
    ];
    const reach = TUNE.reach / sp ** TUNE.reachCurve;
    const watcher = g.hero !== 'panda' && g.hero !== 'babar' ? g.hero : null;
    const s = { t: 0, drinks: [], next: TUNE.first / Math.sqrt(sp), end: null, endT: 0, said: false, kind: 0, taken: 0 };

    function spawn() {
      const free = spots.filter((p) => !s.drinks.some((d) => d.spot === p && !d.gone));
      if (!free.length) return;
      const spot = free[Math.floor(g.random() * free.length)];
      s.kind = (s.kind + 1 + Math.floor(g.random() * 2)) % 3;
      s.drinks.push({ spot, kind: s.kind, k: 0, gone: 0, vx: 0, vy: 0, x: spot.x, y: spot.y, rot: 0 });
      g.sfx.tick();
    }

    function caught() {
      s.end = 'bar';
      s.endT = 0;
      g.sfx.bad();
      g.sfx.pop();
      g.fx.shake(10);
      g.fx.flash('rgba(255,90,200,0.3)', 0.25);
      g.fx.text(W / 2, roof - 34, g.tr({ en: 'PSSHHH!', fr: 'PSCHHH !' }), { size: 38, color: PAL.hibiscus });
      g.say(babarX + 10, seatY - BABAR * 0.95, g.tr({ en: 'Welcome to Babar’s!', fr: 'Bienvenue chez Babar !' }), 1.8);
      g.lose();
    }

    function drawDrink(c, d) {
      const pop = d.gone ? 1 : easeOut(clamp(d.k * 5));
      const h = 54 * pop;
      if (h <= 1) return;
      const a = d.gone ? clamp(1 - d.gone * 2) : 1;
      c.save();
      c.globalAlpha *= a;
      if (!d.gone) {
        // The ring empties as Babar's hand comes closer
        c.strokeStyle = d.k > 0.65 ? PAL.hibiscus : '#ffffff';
        c.lineWidth = 4;
        c.beginPath();
        c.arc(d.x, d.y, 38, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (1 - d.k));
        c.stroke();
      }
      if (d.kind === 0) beerCan(c, d.x, d.y, h, d.rot);
      else bottle(c, d.x, d.y, h * 1.25, d.kind === 1 ? '#8a4b1c' : '#2f7d4f', d.rot);
      c.restore();
    }

    function drawOutside(c) {
      c.fillStyle = vgrad(c, 0, floor + 40, ['#5ab8e8', '#bfe6f5', '#e8f4dc']);
      c.fillRect(0, 0, W, H);
      // Hills and trees going past
      c.fillStyle = '#7fb96a';
      c.beginPath();
      c.moveTo(0, floor);
      for (let x = 0; x <= W; x += 16) c.lineTo(x, roof + 104 + Math.sin((x + s.t * 60) * 0.014) * 26);
      c.lineTo(W, floor);
      c.closePath();
      c.fill();
      for (let i = 0; i < 6; i++) {
        const x = ((i * 110 - s.t * 240) % 660) + 560 - 120;
        c.fillStyle = '#6a4a30';
        c.fillRect(x - 5, roof + 70, 10, 60);
        circle(c, x, roof + 56, 34, i % 2 ? '#3f9a5f' : '#2f8a52');
      }
      // The road
      c.fillStyle = vgrad(c, floor + 40, H, ['#4a4c58', '#35363f']);
      c.fillRect(0, floor + 40, W, H - floor - 40);
      c.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 6; i++) c.fillRect(((i * 110 - s.t * 420) % 660) + 560 - 120, H * 0.9, 58, 7);
    }

    /** The bagnole's profile: a sloping windscreen, then the bonnet. */
    function carPath(c, i) {
      const top = roof - 12 + i;
      const low = floor + 58 - i;
      c.beginPath();
      c.moveTo(8 + i + 30, top);
      c.lineTo(292 - i * 0.4, top);
      c.quadraticCurveTo(312, top + 2, 326, top + 26);
      c.lineTo(366 - i * 0.6, roof + 146 + i * 0.4);
      c.quadraticCurveTo(W - 8 - i, roof + 158 + i * 0.4, W - 8 - i, roof + 196);
      c.lineTo(W - 8 - i, low - 20);
      c.quadraticCurveTo(W - 8 - i, low, W - 28 - i, low);
      c.lineTo(8 + i + 22, low);
      c.quadraticCurveTo(8 + i, low, 8 + i, low - 22);
      c.lineTo(8 + i, top + 34);
      c.quadraticCurveTo(8 + i, top, 8 + i + 30, top);
      c.closePath();
    }

    function drawCar(c) {
      const bar = s.end === 'bar';
      // The body, cut open so we see inside
      ellipse(c, W / 2, floor + 76, 196, 12, 'rgba(10,10,20,0.4)');
      carPath(c, 0);
      c.fillStyle = vgrad(c, roof - 12, floor + 58, ['#e8434e', '#a81f2c']);
      c.fill();
      carPath(c, 14);
      c.fillStyle = bar ? vgrad(c, roof, floor, ['#2a1248', '#541a5e']) : vgrad(c, roof, floor, ['#f4e7d0', '#d8c4a3']);
      c.fill();
      c.save();
      carPath(c, 14);
      c.clip();
      if (!bar) {
        // Windows on the road
        c.fillStyle = 'rgba(150,215,240,0.55)';
        rrect(c, 34, roof + 12, 150, 92, 12);
        c.fill();
        c.beginPath();
        c.moveTo(196, roof + 12);
        c.lineTo(296, roof + 12);
        c.lineTo(350, roof + 104);
        c.lineTo(196, roof + 104);
        c.closePath();
        c.fill();
      } else {
        // Coloured spotlights
        for (let i = 0; i < 5; i++) {
          const a = s.t * 2 + i * 1.26;
          c.fillStyle = `hsla(${(i * 70 + s.t * 120) % 360}, 90%, 62%, 0.22)`;
          c.beginPath();
          c.moveTo(W / 2, roof + 26);
          c.lineTo(W / 2 + Math.cos(a) * 280 - 36, roof + 26 + Math.abs(Math.sin(a)) * 300);
          c.lineTo(W / 2 + Math.cos(a) * 280 + 36, roof + 26 + Math.abs(Math.sin(a)) * 300);
          c.closePath();
          c.fill();
        }
        rrect(c, 188, roof + 24, 120, 34, 8);
        c.fillStyle = '#1a0a26';
        c.fill();
        text(c, 'BAR', 248, roof + 42, { size: 26, color: '#ff5ac8', stroke: '#ffd166', shadow: false });
      }
      c.restore();
      // Seats
      for (const x of [babarX - 44, pandaX - 48]) {
        rrect(c, x - 16, seatY - 104, 30, 116, 12);
        c.fillStyle = vgrad(c, seatY - 104, seatY, ['#4a5572', '#2f3650']);
        c.fill();
        rrect(c, x - 12, seatY - 2, 112, 26, 10);
        c.fillStyle = '#3a4360';
        c.fill();
      }
      // Dashboard and wheel
      rrect(c, 322, floor - 124, 56, 70, 12);
      c.fillStyle = '#39343f';
      c.fill();
      c.strokeStyle = '#1c1a22';
      c.lineWidth = 7;
      c.beginPath();
      c.ellipse(330, seatY - 72, 8, 32, 0.25, 0, Math.PI * 2);
      c.stroke();
      // Wheels
      for (const x of [86, 316]) {
        circle(c, x, floor + 56, 34, '#17171d');
        circle(c, x, floor + 56, 15, '#b8bcc8');
        const a = s.t * 16;
        c.strokeStyle = '#6e7280';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x - Math.cos(a) * 14, floor + 56 - Math.sin(a) * 14);
        c.lineTo(x + Math.cos(a) * 14, floor + 56 + Math.sin(a) * 14);
        c.stroke();
      }
    }

    function drawBabarArm(c) {
      const d = s.drinks.filter((x) => !x.gone).sort((a, b) => b.k - a.k)[0];
      if (!d || s.end) return;
      const k = easeOut(clamp((d.k - 0.15) / 0.85));
      const hx = shoulder[0] + (d.x - shoulder[0]) * k;
      const hy = shoulder[1] + (d.y - shoulder[1]) * k;
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = '#33363c';
      c.lineWidth = 16;
      c.beginPath();
      c.moveTo(shoulder[0], shoulder[1]);
      c.lineTo(hx, hy);
      c.stroke();
      c.restore();
      circle(c, hx, hy, 9, '#efc19f');
    }

    function drawDiscoBall(c) {
      const k = easeOut(clamp(s.endT * 2.5));
      const y = roof + 26 * k;
      c.fillStyle = '#c8ccd8';
      c.fillRect(W / 2 - 1, roof, 2, 12 * k);
      circle(c, W / 2, y + 10, 16 * k, '#d8dce6');
      for (let i = 0; i < 12; i++) {
        const a = i * 0.52 + s.t * 3;
        circle(c, W / 2 + Math.cos(a) * 11 * k, y + 10 + Math.sin(a * 1.7) * 11 * k, 2.2, `hsl(${(i * 30 + s.t * 200) % 360}, 90%, 70%)`);
      }
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        if (!s.said) {
          s.said = true;
          g.say(pandaX - 18, seatY - PANDA * 0.98, g.tr({ en: 'Hoho, Babar, my car isn’t a bar!', fr: 'Hoho, l’Babar, ma voiture y’est pas un bar !' }), 2.1);
        }
        for (const d of s.drinks) {
          if (!d.gone) continue;
          d.gone += dt;
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 900 * dt;
          d.rot += dt * 12;
        }
        s.drinks = s.drinks.filter((d) => d.gone < 0.6);
        if (g.done) {
          if (g.won && !s.end) {
            s.end = 'dry';
            s.endT = 0;
            g.sfx.good();
            g.fx.burst(W / 2, roof + 60, { kind: 'confetti', n: 26 });
          }
          return;
        }
        s.next -= dt;
        if (s.next <= 0 && g.left > reach * 0.55) {
          spawn();
          s.next = (TUNE.gap[0] + g.random() * TUNE.gap[1]) / sp ** TUNE.gapCurve;
        }
        for (const d of s.drinks) {
          if (d.gone) continue;
          d.k += dt / reach;
          if (d.k >= 1) {
            caught();
            return;
          }
        }
      },
      press(x, y) {
        if (s.end) return;
        let best = null;
        let dist = TUNE.touch;
        for (const d of s.drinks) {
          if (d.gone) continue;
          const r = Math.hypot(d.x - x, d.y - y);
          if (r < dist) {
            dist = r;
            best = d;
          }
        }
        if (!best) return;
        best.gone = 0.001;
        best.vx = (best.x < W / 2 ? -1 : 1) * 190;
        best.vy = -340;
        s.taken++;
        g.sfx.coin();
        g.fx.burst(best.x, best.y, { kind: 'spark', n: 8, colors: ['#ffffff', '#ffd166'] });
      },
      draw(c) {
        drawOutside(c);
        drawCar(c);
        if (s.end === 'bar') drawDiscoBall(c);
        const party = s.end === 'bar';
        if (watcher) person(c, watcher, 196, seatY + 4, 150, party ? 'dance' : s.end === 'dry' ? 'cheer' : 'sit', s.t + 2, { hat: g.hat });
        person(c, 'babar', babarX, seatY + 4, BABAR, party ? 'cheer' : s.end === 'dry' ? 'sad' : 'sit', s.t);
        person(c, 'panda', pandaX, seatY + 4, PANDA, party ? 'sad' : 'sit', s.t + 1);
        drawBabarArm(c);
        for (const d of s.drinks) drawDrink(c, d);
      },
      bot() {
        if (s.end) return null;
        const d = s.drinks.filter((x) => !x.gone).sort((a, b) => b.k - a.k)[0];
        return d ? { press: [d.spot.x, d.spot.y] } : null;
      },
    };
  },
};
