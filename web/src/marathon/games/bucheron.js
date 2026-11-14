// The cathode-ray lumberjack (world 10): in Cous's bedroom, Mamar saws Cous's
// 36 cm tube TV in two with a big wood saw, a friend holding it steady. DRAG
// left and right to saw. Now and then Cous's footsteps come closer ("tap
// tap", light under the door, the handle jiggles: the tell), then he peeks in:
// stop sawing! Mamar whistles, saw stuck in the TV: "T'inquiète pas Cous, nous
// on bosse !" (his own recording, played by core/voice.js when the bubble
// shows). Sawing while Cous looks = caught. Cut through before the end = two
// TVs. Mamar and Cous are always in it; the hero holds the TV (or a friend).

import { person, head, rrect, circle, ellipse, vgrad, text, OUTFITS, PAL } from '../art.js';

/** Tuning (seconds at speed 1, divided by speed unless noted). */
const TUNE = {
  need: 1500, // finger travel (units) to cut through at speed 1
  needCurve: 0.4,
  maxRate: 1500, // travel counted per second at most (no flick cheats)
  firstCalm: [0.95, 0.4],
  calm: [0.8, 0.5],
  tell: 0.45, // ÷ speed^tellCurve, like the office escape
  tellCurve: 0.45,
  open: 0.12,
  look: [0.5, 0.3],
  close: 0.16,
  slack: 10, // units of saw movement forgiven while he looks
};

const NEXT = { calm: 'tell', tell: 'open', open: 'look', look: 'close', close: 'calm' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export default {
  id: 'bucheron',
  world: 'w10',
  input: 'drag',
  base: 5.5,
  min: 3.2,
  survive: false,
  verb: { en: 'SAW!', fr: 'SCIE !' },
  title: { en: 'The cathode-ray lumberjack', fr: 'Eul’ bûcheron cathodique' },
  howto: {
    en: 'Mamar saws Cous’s TV in two. Drag left and right to saw, and stop when Cous peeks in!',
    fr: 'Mamar scie la télé d’Cous en deux. Glisse à gauche et à droite pour scier, et arrête quand Cous passe la tête !',
  },
  winLine: { en: 'Two TVs for the price of one!', fr: 'Deux télés pour eul’ prix d’une !' },
  rival: ['cous', 'romain'],
  rivalLine: { en: 'My 36 cm… it still worked!', fr: 'Ma 36 cm… elle marchait encore !' },
  loseLine: { en: 'Hoho… we were working, honest.', fr: 'Hoho… on bossait, hein.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const need = TUNE.need / sp ** TUNE.needCurve; // faster games, a shorter cut
    const feetY = H * 0.82;
    const tv = { x: 186, w: 144, h: 112 }; // standing on the floor, centre x
    const tvTop = feetY - tv.h;
    const MAMAR = 236;
    const mamarX = 334;
    const HELPER = 196;
    const helperX = 58;
    const helper = g.hero !== 'mamar' && g.hero !== 'cous' ? g.hero : g.friend(['mamar', 'cous']);
    const door = { x0: 150, x1: 232, top: feetY - 330, bottom: feetY - 40 };
    const s = {
      t: 0,
      phase: 'calm',
      pt: 0,
      len: (TUNE.firstCalm[0] + g.random() * TUNE.firstCalm[1]) / sp,
      finger: null,
      lastX: 0,
      travel: 0,
      moved: 0, // saw movement while he looks
      still: 0, // seconds since the saw last moved
      sawX: 0, // the blade's left-right offset
      dir: 0,
      peeks: 0,
      end: null, // null | 'cut' | 'caught' | 'late'
      endT: 0,
      dust: [],
    };

    function phaseLength(p) {
      if (p === 'calm') return (TUNE.calm[0] + g.random() * TUNE.calm[1]) / sp;
      if (p === 'tell') return TUNE.tell / sp ** TUNE.tellCurve;
      if (p === 'open') return TUNE.open / sp;
      if (p === 'look') return (TUNE.look[0] + g.random() * TUNE.look[1]) / sp;
      return TUNE.close / sp;
    }

    function enter(p) {
      s.phase = p;
      s.pt = 0;
      s.len = phaseLength(p);
      if (p === 'tell') g.sfx.tick();
      if (p === 'open') {
        g.sfx.click();
        s.moved = 0;
      }
      if (p === 'look') {
        s.peeks++;
        if (s.peeks === 1) g.say(mamarX - 10, feetY - MAMAR * 1.02, g.tr({ en: 'Don’t worry Cous, we’re working!', fr: 'T’inquiète pas Cous, nous on bosse !' }), 1.9);
        else g.say(mamarX - 10, feetY - MAMAR * 1.02, g.tr({ en: 'Whistle whistle ♪', fr: 'Fiou fiou ♪' }), 1.2);
      }
    }

    const watching = () => s.phase === 'look' || (s.phase === 'open' && s.pt / s.len > 0.5);

    function finish(kind) {
      s.end = kind;
      s.endT = 0;
      s.finger = null;
      if (kind === 'cut') {
        g.sfx.good();
        g.sfx.sizzle();
        g.fx.shake(10);
        g.fx.burst(tv.x, tvTop + tv.h * 0.4, { kind: 'spark', n: 26, colors: ['#bfe8ff', '#ffffff', '#ffd166'] });
        g.fx.burst(tv.x, tvTop + 10, { kind: 'smoke', n: 10 });
        g.fx.burst(tv.x, tvTop - 40, { kind: 'confetti', n: 24 });
        g.say(tv.x, tvTop - 70, g.tr({ en: 'There you go, two TVs!', fr: 'Et voilà, deux télés !' }), 1.8);
        g.win();
      } else if (kind === 'caught') {
        g.sfx.bad();
        g.fx.shake(14);
        g.fx.flash('rgba(239,45,107,0.3)', 0.2);
        g.fx.text(tv.x, tvTop - 70, g.tr({ en: 'BUSTED!', fr: 'GRILLÉS !' }), { size: 40, color: PAL.hibiscus });
        g.say(door.x1 + 10, door.top + 70, g.tr({ en: 'My TV?!', fr: 'Ma télé ?!' }), 1.6);
        g.lose();
      } else {
        g.sfx.bad();
        g.say(door.x1 + 10, door.top + 70, g.tr({ en: 'Hey! What are you doing to my TV?', fr: 'Hé ! Vous faites quoi à ma télé ?' }), 1.6);
      }
    }

    /** How far the door is open: 0 shut, 1 Cous's head in. */
    function opening() {
      if (s.end === 'caught' || s.end === 'late') return 1;
      if (s.phase === 'open') return s.pt / s.len;
      if (s.phase === 'look') return 1;
      if (s.phase === 'close') return 1 - s.pt / s.len;
      return 0;
    }

    function drawRoom(c) {
      // Teenager's bedroom: wallpaper with stripes, a poster, the floor
      c.fillStyle = vgrad(c, 0, feetY, ['#e9d7b9', '#d9c19d']);
      c.fillRect(0, 0, W, feetY);
      c.fillStyle = 'rgba(150,110,70,0.12)';
      for (let x = 0; x < W; x += 36) c.fillRect(x, 0, 14, feetY - 40);
      // Poster of a beach (Martinique, of course)
      rrect(c, 268, 120, 104, 136, 6);
      c.fillStyle = vgrad(c, 120, 256, ['#5ab8e8', '#c4ecf7']);
      c.fill();
      c.fillStyle = PAL.sand;
      c.fillRect(268, 220, 104, 36);
      circle(c, 344, 150, 12, '#ffd166');
      text(c, 'MADININA', 320, 238, { size: 14, color: '#ffffff', shadow: false });
      // The door: daylight from the corridor when it opens
      const o = opening();
      rrect(c, door.x0 - 8, door.top - 8, door.x1 - door.x0 + 16, door.bottom - door.top + 8, 4);
      c.fillStyle = '#b08a5e';
      c.fill();
      rrect(c, door.x0, door.top, door.x1 - door.x0, door.bottom - door.top, 3);
      c.fillStyle = '#fff3d6';
      c.fill();
      const gap = 40 * o;
      if (o > 0) {
        c.save();
        rrect(c, door.x0, door.top, gap + 6, door.bottom - door.top, 3);
        c.clip();
        // Cous peeking round the door
        head(c, 'cous', door.x0 + gap - 18, door.top + 110, 96, { rot: 0.18 });
        c.restore();
      }
      rrect(c, door.x0 + gap, door.top, door.x1 - door.x0 - gap, door.bottom - door.top, 3);
      c.fillStyle = vgrad(c, door.top, door.bottom, ['#c79a68', '#a97c4e']);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.12)';
      rrect(c, door.x0 + gap + 10, door.top + 16, door.x1 - door.x0 - gap - 20, 110, 4);
      c.fill();
      const jiggle = s.phase === 'tell' ? Math.sin(s.pt * 50) * 0.4 : 0;
      c.save();
      c.translate(door.x1 - 14, door.top + 160);
      c.rotate(jiggle);
      rrect(c, -10, -3, 14, 6, 3);
      c.fillStyle = '#f2c14e';
      c.fill();
      c.restore();
      // Light under the door and footsteps: Cous is coming
      if (s.phase === 'tell' && !s.end) {
        c.fillStyle = 'rgba(255,240,180,0.85)';
        c.fillRect(door.x0, door.bottom - 4, door.x1 - door.x0, 4);
        const k = s.pt / s.len;
        text(c, g.tr({ en: 'tap tap', fr: 'tap tap' }), door.x0 - 30 + k * 10, door.top + 40 - (k * 20) % 10, { size: 15, color: 'rgba(60,40,30,0.7)', shadow: false });
      }
      // Floor
      c.fillStyle = vgrad(c, feetY - 40, H, ['#9c6b45', '#7d5233']);
      c.fillRect(0, feetY - 40, W, H - feetY + 40);
      c.strokeStyle = 'rgba(60,30,10,0.18)';
      c.lineWidth = 2;
      for (let y = feetY - 20; y < H; y += 26) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(W, y);
        c.stroke();
      }
    }

    /** The CRT, whole or as one of its halves (side -1 left, 1 right). */
    function drawTV(c, side = 0, shift = 0, tilt = 0) {
      const x0 = tv.x - tv.w / 2;
      c.save();
      if (side) {
        c.translate(tv.x + side * 4 + shift * side, feetY);
        c.rotate(tilt * side);
        c.translate(-tv.x, -feetY);
        c.beginPath();
        if (side < 0) c.rect(x0 - 10, tvTop - 80, tv.w / 2 + 10, tv.h + 90);
        else c.rect(tv.x, tvTop - 80, tv.w / 2 + 10, tv.h + 90);
        c.clip();
      }
      ellipse(c, tv.x, feetY, tv.w * 0.55, 8, 'rgba(30,15,5,0.3)');
      // Rabbit-ear aerial
      c.strokeStyle = '#3a3a44';
      c.lineWidth = 3;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(tv.x + 40, tvTop);
      c.lineTo(tv.x + 10, tvTop - 54);
      c.moveTo(tv.x + 40, tvTop);
      c.lineTo(tv.x + 72, tvTop - 50);
      c.stroke();
      circle(c, tv.x + 40, tvTop - 2, 7, '#3a3a44');
      rrect(c, x0, tvTop, tv.w, tv.h, 14);
      c.fillStyle = vgrad(c, tvTop, feetY, ['#d8d2c4', '#b4ad9c']);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.25)';
      rrect(c, x0 + 6, tvTop + 4, tv.w - 12, 10, 5);
      c.fill();
      // The bulging screen, with snow
      const sx = x0 + 12;
      const sy = tvTop + 12;
      const sw = tv.w - 48;
      const sh = tv.h - 24;
      rrect(c, sx, sy, sw, sh, 16);
      c.fillStyle = '#2b3138';
      c.fill();
      c.save();
      rrect(c, sx + 3, sy + 3, sw - 6, sh - 6, 14);
      c.clip();
      const dead = s.end === 'cut';
      for (let i = 0; i < 70; i++) {
        const n = Math.sin(i * 12.9898 + Math.floor(s.t * 24) * 78.233) * 43758.5453;
        const f = n - Math.floor(n);
        const m = Math.sin(i * 4.1 + Math.floor(s.t * 24) * 1.7) * 9999;
        const f2 = m - Math.floor(m);
        c.fillStyle = dead ? 'rgba(20,20,24,0.4)' : `rgba(220,230,240,${0.25 + f * 0.6})`;
        c.fillRect(sx + f * sw, sy + f2 * sh, 6, 3);
      }
      const shine = c.createRadialGradient(sx + sw * 0.3, sy + sh * 0.25, 2, sx + sw * 0.3, sy + sh * 0.25, sw * 0.7);
      shine.addColorStop(0, 'rgba(255,255,255,0.28)');
      shine.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = shine;
      c.fillRect(sx, sy, sw, sh);
      c.restore();
      // Knobs and the size sticker
      circle(c, x0 + tv.w - 18, tvTop + 30, 7, '#6d675a');
      circle(c, x0 + tv.w - 18, tvTop + 54, 7, '#6d675a');
      rrect(c, x0 + tv.w - 30, tvTop + 74, 24, 12, 3);
      c.fillStyle = '#e83a4a';
      c.fill();
      text(c, '36', x0 + tv.w - 18, tvTop + 80, { size: 9, color: '#ffffff', shadow: false });
      // The cut so far
      if (!side) {
        const depth = clamp(s.travel / need) * tv.h;
        if (depth > 0) {
          c.fillStyle = '#2a1d14';
          c.fillRect(tv.x - 2, tvTop, 4, depth);
        }
      }
      c.restore();
    }

    function drawSaw(c) {
      const depth = clamp(s.travel / need) * tv.h;
      const y = tvTop + depth - 2;
      const hx = 278 + s.sawX;
      // Blade, teeth down
      c.save();
      c.beginPath();
      c.moveTo(hx, y - 22);
      c.lineTo(hx - 190, y - 6);
      c.lineTo(hx - 190, y + 4);
      c.lineTo(hx, y + 4);
      c.closePath();
      c.fillStyle = vgrad(c, y - 22, y + 4, ['#e9edf2', '#a9b1bc']);
      c.fill();
      c.fillStyle = '#8a929e';
      for (let x = hx - 188; x < hx - 4; x += 8) {
        c.beginPath();
        c.moveTo(x, y + 4);
        c.lineTo(x + 4, y + 9);
        c.lineTo(x + 8, y + 4);
        c.closePath();
        c.fill();
      }
      // Wooden handle
      rrect(c, hx - 4, y - 34, 42, 40, 12);
      c.fillStyle = '#b8743a';
      c.fill();
      rrect(c, hx + 8, y - 24, 20, 20, 7);
      c.fillStyle = '#e9d7b9';
      c.fill();
      c.restore();
      return [hx + 22, y - 14];
    }

    /** An arm (shirt sleeve and hand) from a shoulder to a point. */
    function arm(c, id, sx, sy, ex, ey, k) {
      const o = OUTFITS[id] || OUTFITS.panda;
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = o.bareArms ? o.skin : o.pattern === 'madras' ? '#f0a92b' : o.shirt;
      c.lineWidth = k * 0.075;
      c.beginPath();
      c.moveTo(sx, sy);
      c.lineTo(ex, ey);
      c.stroke();
      circle(c, ex, ey, k * 0.04, o.skin);
      c.restore();
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        s.still += dt;
        for (const d of s.dust) {
          d.x += d.vx * dt;
          d.y += d.vy * dt;
          d.vy += 500 * dt;
          d.life -= dt;
        }
        s.dust = s.dust.filter((d) => d.life > 0 && d.y < feetY);
        if (g.done && !s.end) finish('late');
        if (s.end) return;
        s.pt += dt;
        if (s.pt >= s.len) enter(NEXT[s.phase]);
      },
      press(x) {
        if (s.end) return;
        s.finger = x;
        s.lastX = x;
      },
      move(x) {
        if (s.end || s.finger === null) return;
        const dx = x - s.lastX;
        s.lastX = x;
        s.finger = x;
        if (!dx) return;
        const step = Math.min(Math.abs(dx), TUNE.maxRate / 60);
        s.sawX = clamp(s.sawX + dx * 0.7, -46, 46);
        s.still = 0;
        if (watching()) {
          s.moved += step;
          if (s.moved > TUNE.slack) {
            finish('caught');
            return;
          }
        }
        s.travel += step;
        const d = Math.sign(dx);
        if (d !== s.dir) {
          s.dir = d;
          g.sfx.tick();
        }
        if (g.random() < 0.35) s.dust.push({ x: tv.x + (g.random() - 0.5) * 8, y: tvTop + clamp(s.travel / need) * tv.h, vx: (g.random() - 0.5) * 120, vy: -60 - g.random() * 80, life: 0.6 });
        if (s.travel >= need) finish('cut');
      },
      release() {
        s.finger = null;
      },
      draw(c) {
        drawRoom(c);
        // Halves falling apart once cut
        if (s.end === 'cut') {
          const k = clamp(s.endT / 0.5);
          drawTV(c, -1, k * 14, k * 0.16);
          drawTV(c, 1, k * 14, k * 0.16);
        } else drawTV(c);
        for (const d of s.dust) circle(c, d.x, d.y, 2.5, 'rgba(240,226,190,0.9)');
        // The friend holding the TV steady
        const hk = HELPER * 0.95;
        person(c, helper, helperX, feetY + 6, HELPER, s.end === 'cut' ? 'cheer' : s.end ? 'sad' : 'idle', s.t, { hat: helper === g.hero ? g.hat : 'none' });
        if (!s.end) arm(c, helper, helperX + hk * 0.12, feetY + 6 - hk * 0.43, tv.x - tv.w / 2 + 6, tvTop + 40, HELPER);
        // Mamar: sawing, or whistling innocently, hands behind his back
        const hiding = !s.end && s.still > 0.12 && (watching() || s.phase === 'close');
        const sawing = !s.end && !hiding;
        const mPose = s.end === 'cut' ? 'cheer' : s.end ? 'sad' : 'idle';
        person(c, 'mamar', mamarX, feetY + 4, MAMAR, mPose, s.t, { flip: true });
        if (s.end !== 'cut') {
          const [hx, hy] = drawSaw(c);
          if (sawing) arm(c, 'mamar', mamarX - MAMAR * 0.11, feetY + 4 - MAMAR * 0.42, hx, hy, MAMAR);
        }
        if (hiding) text(c, '♪', mamarX - 50, feetY - MAMAR * 1.05 + Math.sin(s.t * 6) * 4, { size: 26, color: PAL.violet, shadow: false });
        // Progress: how far through the TV
        if (!s.end) {
          const k = clamp(s.travel / need);
          rrect(c, tv.x - 60, feetY + 26, 120, 10, 5);
          c.fillStyle = 'rgba(255,255,255,0.3)';
          c.fill();
          rrect(c, tv.x - 60, feetY + 26, 120 * k, 10, 5);
          c.fillStyle = PAL.mango;
          c.fill();
        }
        if (watching() && !s.end) text(c, '!', door.x1 + 20, door.top + 40, { size: 38, color: PAL.hibiscus, stroke: '#ffffff' });
        if (s.finger === null && !s.end && g.elapsed < 1.2) text(c, g.tr({ en: '← drag to saw →', fr: '← glisse pour scier →' }), W / 2, H - 76, { size: 16, color: 'rgba(60,40,30,0.6)', shadow: false });
      },
      bot() {
        if (s.end) return null;
        const safe = s.phase === 'calm' || s.phase === 'close';
        if (!safe) return null;
        if (s.finger === null) return { press: [200, feetY] };
        // Back and forth, about 1080 units a second
        const k = Math.floor(s.t * 60);
        const x = 200 + (k % 16 < 8 ? (k % 8) * 18 - 72 : 72 - (k % 8) * 18);
        return { move: [x, feetY] };
      },
    };
  },
};
