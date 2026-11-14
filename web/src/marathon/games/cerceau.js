// The ring of fire (world 10): under the big top at night, Mamar the
// ringmaster holds up a flaming hoop on a pole and orders Panda: "Allez Panda,
// saute tout de suite dans eul' cerceau en feu !" (his own recording, played
// by core/voice.js when the bubble shows). HOLD to make Panda crouch and build
// up his jump (a dotted line shows where he will fly), let go when it goes
// through the hoop. Through: "Hoho !" and applause. Too low: he headbutts
// Mamar. On the rim: singed afro and smoke. Way too high: over the hoop.
// Mamar and Panda are always in it; the hero, if someone else, cheers in front.

import { person, rrect, circle, ellipse, vgrad, text, bulbs, PAL } from '../art.js';
import { handOf } from './lighter.js';

/** Tuning. */
const TUNE = {
  rate: 0.62, // jump charge per second at speed 1 (× speed^rateCurve)
  rateCurve: 0.3,
  lift: [30, 330], // apex height above the take-off: charge 0 → 30, charge 1 → 360
  vx: 330, // flight speed, units per second (× √speed)
  ry: 62, // the hoop's half height (seen almost edge-on: a tall ellipse)
  rx: 20,
  pass: 44, // the body centre must cross within this of the hoop centre
  hoop: [150, 290], // hoop centre, above the pedestal top (random per game)
  sway: 26, // hoop moves up and down (× (speed - 1)): still at speed 1
  swayW: 2.2,
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export default {
  id: 'cerceau',
  world: 'w10',
  input: 'hold',
  base: 4.5,
  min: 3,
  survive: false,
  verb: { en: 'JUMP!', fr: 'SAUTE !' },
  title: { en: 'The ring of fire', fr: 'Eul’ cercle de feu' },
  howto: {
    en: 'Mamar makes Panda jump through the flaming hoop. Hold to build up the jump, let go when the dotted line goes through the hoop!',
    fr: 'Mamar fait sauter Panda dans eul’ cerceau en feu. Maintiens pour prendre de l’élan, lâche quand les pointillés passent dans eul’ cerceau !',
  },
  winLine: { en: 'Not even singed!', fr: 'Même pas roussi !' },
  rival: ['mamar', 'babar'],
  rivalLine: { en: 'I wanted a flambéed Panda…', fr: 'Me j’voulais un Panda flambé…' },
  loseLine: { en: 'Hoho… it smells of burnt hair.', fr: 'Hoho… ça sent eul’ cramé.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const feetY = H * 0.8;
    const padX = 96; // Panda's pedestal
    const padTop = feetY - 70;
    const body0 = { x: padX, y: padTop - 46 }; // Panda's body centre on the pedestal
    const hoopX = 205;
    const mamarX = 214;
    const MAMAR = 175;
    const matX = 336;
    const landY = feetY - 16 - 40; // body centre lying on the mattress
    const rate = TUNE.rate * sp ** TUNE.rateCurve;
    const vx = TUNE.vx * Math.sqrt(sp);
    const hoopBase = padTop - (TUNE.hoop[0] + g.random() * (TUNE.hoop[1] - TUNE.hoop[0]));
    const sway = TUNE.sway * (sp - 1);
    const phase = g.random() * Math.PI * 2;
    const watcher = g.hero !== 'panda' && g.hero !== 'mamar' ? g.hero : null;
    const s = {
      t: 0,
      hold: false,
      charge: 0,
      fly: null, // { x, y, apex, k, spin }
      end: null, // null | 'through' | 'rim' | 'over' | 'bonk' | 'late'
      endT: 0,
      fall: null, // after a crash: { x, y, vy }
      said: false,
      botAt: 0.25 + g.random() * 0.2,
    };

    const hoopY = (t) => hoopBase + sway * Math.sin(t * TUNE.swayW + phase);
    const apexFor = (charge) => body0.y - (TUNE.lift[0] + charge * TUNE.lift[1]);
    /** Where the body is at x on the parabola with this apex (apex over the hoop). */
    const arcY = (x, apex) => apex + ((body0.y - apex) / (hoopX - body0.x) ** 2) * (x - hoopX) ** 2;
    const crossIn = (hoopX - body0.x) / vx; // seconds from take-off to the hoop

    function jump() {
      s.hold = false;
      s.fly = { x: body0.x, y: body0.y, apex: apexFor(s.charge), spin: 0, checked: false };
      g.sfx.whoosh();
    }

    function finish(kind) {
      s.end = kind;
      s.endT = 0;
      if (kind === 'through') {
        g.sfx.hoho();
        g.sfx.good();
        g.fx.burst(hoopX, hoopY(s.t), { kind: 'confetti', n: 34 });
        g.fx.burst(hoopX, hoopY(s.t), { kind: 'spark', n: 14, colors: ['#ffd166', '#ff8c42'] });
        g.say(matX - 20, landY - 90, g.tr({ en: 'Hoho!', fr: 'Hoho !' }), 1.4);
        g.win();
        return;
      }
      g.sfx.bad();
      g.fx.shake(12);
      if (kind === 'rim') {
        g.sfx.sizzle();
        g.fx.burst(s.fly.x, s.fly.y, { kind: 'smoke', n: 16 });
        g.fx.burst(s.fly.x, s.fly.y, { kind: 'spark', n: 12, colors: ['#ffd166', '#ff6b3d'] });
        g.fx.text(s.fly.x, s.fly.y - 70, g.tr({ en: 'FSSHH!', fr: 'FSSHH !' }), { size: 34, color: PAL.mango });
        s.fall = { x: s.fly.x, y: s.fly.y, vy: 0, vx: -110 };
      } else if (kind === 'bonk') {
        g.sfx.hit();
        g.fx.burst(s.fly.x, s.fly.y, { kind: 'spark', n: 10, colors: ['#ffffff', '#ffd166'] });
        g.fx.text(s.fly.x, s.fly.y - 60, g.tr({ en: 'BONK!', fr: 'BONK !' }), { size: 36, color: PAL.hibiscus });
        g.say(mamarX + 30, feetY - MAMAR * 1.02, g.tr({ en: 'In the hoop, not in my head!', fr: 'Dans eul’ cerceau, pas dans ma tête !' }), 1.6);
        s.fall = { x: s.fly.x, y: s.fly.y, vy: -160, vx: -140 };
      } else if (kind === 'over') {
        g.say(mamarX + 30, feetY - MAMAR * 1.02, g.tr({ en: 'INTO the hoop, I said!', fr: 'DANS eul’ cerceau, j’ai dit !' }), 1.6);
      } else {
        g.say(mamarX + 30, feetY - MAMAR * 1.02, g.tr({ en: 'Well? Jump!', fr: 'Bah alors ? Saute !' }), 1.6);
      }
      g.lose();
    }

    function drawTent(c) {
      c.fillStyle = vgrad(c, 0, feetY, ['#1b1338', '#3b1f4f', '#5a2a4a']);
      c.fillRect(0, 0, W, feetY);
      // The big top's stripes, fanning from the top of the screen
      c.save();
      for (let i = -6; i <= 6; i++) {
        c.fillStyle = i % 2 ? 'rgba(232,58,74,0.32)' : 'rgba(255,240,220,0.08)';
        c.beginPath();
        c.moveTo(W / 2, -60);
        c.lineTo(W / 2 + i * 70 - 35, feetY - 40);
        c.lineTo(W / 2 + i * 70 + 35, feetY - 40);
        c.closePath();
        c.fill();
      }
      c.restore();
      bulbs(c, -10, 96, W + 10, 120, s.t, 11);
      // The crowd's seats, a dark curve with a few faces lit by the lights
      c.fillStyle = 'rgba(15,8,30,0.75)';
      c.beginPath();
      c.moveTo(0, feetY - 30);
      c.quadraticCurveTo(W / 2, feetY - 90, W, feetY - 30);
      c.lineTo(W, feetY);
      c.lineTo(0, feetY);
      c.closePath();
      c.fill();
      for (let i = 0; i < 14; i++) {
        const x = 14 + i * 28;
        const y = feetY - 44 - Math.sin((x / W) * Math.PI) * 24 + Math.sin(s.t * 6 + i) * (s.end === 'through' ? 4 : 1);
        circle(c, x, y, 7, 'rgba(255,214,170,0.22)');
      }
      // Spotlight on the hoop
      const hy = hoopY(s.t);
      const spot = c.createLinearGradient(0, 0, 0, feetY);
      spot.addColorStop(0, 'rgba(255,240,190,0.0)');
      spot.addColorStop(1, 'rgba(255,240,190,0.16)');
      c.fillStyle = spot;
      c.beginPath();
      c.moveTo(hoopX - 20, 0);
      c.lineTo(hoopX + 20, 0);
      c.lineTo(hoopX + 120, feetY);
      c.lineTo(hoopX - 120, feetY);
      c.closePath();
      c.fill();
      ellipse(c, hoopX, hy, 90, 110, 'rgba(255,150,60,0.08)');
      // The ring: sawdust with a red rim
      c.fillStyle = vgrad(c, feetY - 20, H, ['#c9965c', '#a8743f']);
      c.fillRect(0, feetY - 10, W, H - feetY + 10);
      ellipse(c, W / 2, feetY + 30, W * 0.62, 46, 'rgba(232,58,74,0.55)');
      ellipse(c, W / 2, feetY + 30, W * 0.58, 40, '#d8a96c');
    }

    function drawPedestal(c) {
      const w = 74;
      ellipse(c, padX, feetY, w * 0.62, 10, 'rgba(20,10,40,0.3)');
      c.save();
      rrect(c, padX - w / 2, padTop, w, feetY - padTop, 10);
      c.clip();
      for (let i = 0; i < 6; i++) {
        c.fillStyle = i % 2 ? '#e83a4a' : '#fff1de';
        c.fillRect(padX - w / 2 + (i * w) / 6, padTop, w / 6 + 1, feetY - padTop);
      }
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(padX + w * 0.2, padTop, w * 0.3, feetY - padTop);
      c.restore();
      ellipse(c, padX, padTop, w / 2, 9, '#ffd166');
      ellipse(c, padX - 8, padTop - 2, w / 4, 3, 'rgba(255,255,255,0.5)');
    }

    function drawMattress(c) {
      ellipse(c, matX, feetY + 4, 58, 9, 'rgba(20,10,40,0.3)');
      rrect(c, matX - 54, feetY - 26, 108, 30, 12);
      c.fillStyle = vgrad(c, feetY - 26, feetY + 4, ['#4fb3e8', '#2a7fb8']);
      c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.4)';
      c.lineWidth = 2;
      for (let i = 1; i < 4; i++) {
        c.beginPath();
        c.moveTo(matX - 54 + i * 27, feetY - 24);
        c.lineTo(matX - 54 + i * 27, feetY + 2);
        c.stroke();
      }
    }

    /** Half of the burning hoop: 'back' (behind Panda) or 'front'. */
    function drawHoop(c, half) {
      const hy = hoopY(s.t);
      const a0 = half === 'back' ? -Math.PI / 2 : Math.PI / 2;
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = half === 'back' ? '#b8742a' : '#f2b13a';
      c.lineWidth = 9;
      c.beginPath();
      c.ellipse(hoopX, hy, TUNE.rx, TUNE.ry, 0, a0, a0 + Math.PI);
      c.stroke();
      // Flames all along this half, flickering
      const n = 11;
      for (let i = 0; i <= n; i++) {
        const a = a0 + (i / n) * Math.PI;
        const px = hoopX + Math.cos(a) * TUNE.rx;
        const py = hy + Math.sin(a) * TUNE.ry;
        const f = 0.75 + 0.35 * Math.sin(s.t * 19 + i * 2.3) + 0.15 * Math.sin(s.t * 31 + i);
        const out = Math.atan2(Math.sin(a) * TUNE.ry, Math.cos(a) * TUNE.rx);
        const fx = px + Math.cos(out) * 4;
        const fy = py + Math.sin(out) * 4;
        const h = 22 * f;
        c.save();
        c.translate(fx, fy);
        c.fillStyle = half === 'back' ? 'rgba(255,110,40,0.75)' : 'rgba(255,120,40,0.92)';
        c.beginPath();
        c.moveTo(-6, 0);
        c.quadraticCurveTo(-5, -h * 0.6, 0, -h);
        c.quadraticCurveTo(5, -h * 0.6, 6, 0);
        c.closePath();
        c.fill();
        c.fillStyle = 'rgba(255,214,102,0.95)';
        c.beginPath();
        c.moveTo(-3, 0);
        c.quadraticCurveTo(-2, -h * 0.4, 0, -h * 0.62);
        c.quadraticCurveTo(2, -h * 0.4, 3, 0);
        c.closePath();
        c.fill();
        c.restore();
      }
      c.restore();
    }

    function drawPole(c) {
      const [hx, hy] = handOf('mamar', mamarX, feetY, MAMAR, 'cheer', 0.4, true);
      const top = hoopY(s.t) + TUNE.ry - 4;
      c.save();
      c.lineCap = 'round';
      c.strokeStyle = '#6b4a2e';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(hx, hy + 10);
      c.lineTo(hoopX, top);
      c.stroke();
      c.restore();
    }

    /** Panda curled up mid-air, spinning. */
    function drawFlyingPanda(c, x, y, spin, singed) {
      c.save();
      c.translate(x, y);
      c.rotate(spin);
      person(c, 'panda', 0, 46, 112, 'cheer', s.t, { squash: 0.8 });
      if (singed) drawSoot(c, 0, -15);
      c.restore();
    }

    /** Black soot and a frizzy singed afro on the head at (x, y). */
    function drawSoot(c, x, y) {
      for (let i = 0; i < 9; i++) {
        const a = -Math.PI + (i / 8) * Math.PI;
        circle(c, x + Math.cos(a) * 26, y - 22 + Math.sin(a) * 18, 10, 'rgba(40,28,22,0.9)');
      }
      ellipse(c, x, y, 26, 18, 'rgba(30,20,20,0.35)');
    }

    return {
      update(dt) {
        s.t += dt;
        s.endT += dt;
        if (!s.said && s.t > 0.05) {
          s.said = true;
          // Mamar's order, in his own recording
          // (high up, clear of the hoop)
          g.say(290, 215, g.tr({ en: 'Come on Panda, jump in the flaming hoop right now!', fr: 'Allez Panda, saute tout de suite dans eul’ cerceau en feu !' }), 2);
        }
        if (g.done && !s.end && !s.fly) finish('late');
        if (s.hold && !s.fly && !s.end) {
          s.charge = Math.min(1, s.charge + rate * dt);
          if (Math.floor(s.charge * 12) !== Math.floor((s.charge - rate * dt) * 12)) g.sfx.tick();
        }
        if (s.fall) {
          s.fall.vy += 1400 * dt;
          s.fall.y = Math.min(feetY - 30, s.fall.y + s.fall.vy * dt);
          if (s.fall.y < feetY - 30) s.fall.x = Math.max(150, s.fall.x + s.fall.vx * dt); // bounces back, off Mamar
        }
        const f = s.fly;
        if (f && !s.fall) {
          f.x += vx * dt;
          f.spin += dt * 9;
          f.y = Math.min(landY, arcY(f.x, f.apex));
          if (!f.checked && f.x >= hoopX - TUNE.rx) {
            f.checked = true;
            const d = arcY(hoopX, f.apex) - hoopY(s.t);
            if (Math.abs(d) <= TUNE.pass) finish('through');
            else if (d < -(TUNE.ry + 24)) {
              s.overHoop = true; // sails over the top, lands on the mattress
            } else if (d > TUNE.ry + 8) finish('bonk'); // under the hoop: into the pole and Mamar
            else finish('rim');
          }
          if (f.x >= matX - 20 && f.y >= landY - 1) {
            f.x = Math.min(f.x, matX + 10);
            if (!s.landed) {
              s.landed = true;
              g.sfx.pop();
              g.fx.burst(f.x, feetY - 20, { kind: 'smoke', n: 6 });
              if (s.overHoop) finish('over');
            }
          }
          if (s.landed) f.x = Math.min(f.x, matX + 10);
        }
      },
      press() {
        if (s.fly || s.end) return;
        s.hold = true;
        g.sfx.tap();
      },
      release() {
        if (!s.hold || s.fly || s.end) return;
        jump();
      },
      draw(c) {
        drawTent(c);
        drawPedestal(c);
        drawMattress(c);
        drawHoop(c, 'back');
        // Mamar the ringmaster, the hoop high on his pole
        const mamarPose = s.end === 'through' ? 'cheer' : s.end === 'bonk' ? 'sad' : 'cheer';
        person(c, 'mamar', mamarX, feetY, MAMAR, mamarPose, s.end === 'through' ? s.t : 0.4, { flip: true });
        // His ringmaster's top hat
        const hatY = feetY - MAMAR * 0.845;
        rrect(c, mamarX - 20, hatY - 34, 38, 34, 5);
        c.fillStyle = '#1c1830';
        c.fill();
        c.fillStyle = '#e83a4a';
        c.fillRect(mamarX - 20, hatY - 12, 38, 6);
        ellipse(c, mamarX - 1, hatY, 30, 6, '#1c1830');
        if (s.end !== 'through') drawPole(c);
        // Panda: crouching on the pedestal, flying, on the mattress or on the floor
        if (s.fall) {
          const y = s.fall.y;
          if (y >= feetY - 31) {
            person(c, 'panda', s.fall.x, feetY, 112, 'sit', s.t);
            if (s.end === 'rim') {
              drawSoot(c, s.fall.x, feetY - 112 * 0.56);
              if (Math.floor(s.t * 6) % 2) ellipse(c, s.fall.x + 20, feetY - 112 * 0.95 - (s.t * 30) % 30, 8, 10, 'rgba(120,120,130,0.4)');
            } else {
              for (let i = 0; i < 3; i++) {
                const a = s.t * 5 + (i * Math.PI * 2) / 3;
                text(c, '★', s.fall.x + Math.cos(a) * 28, feetY - 112 * 0.9 + Math.sin(a) * 8, { size: 16, color: PAL.mango, shadow: false });
              }
            }
          } else drawFlyingPanda(c, s.fall.x, y, s.t * 6, s.end === 'rim');
        } else if (s.fly) {
          if (s.landed) person(c, 'panda', s.fly.x, feetY - 18, 112, s.end === 'through' ? 'cheer' : 'sad', s.t);
          else drawFlyingPanda(c, s.fly.x, s.fly.y, s.fly.spin, false);
        } else {
          const crouch = s.hold ? 1 - s.charge * 0.28 : 1;
          const shiver = s.hold ? Math.sin(s.t * 60) * s.charge * 2 : 0;
          person(c, 'panda', padX + shiver, padTop, 112, s.end === 'late' ? 'sad' : 'idle', s.t, { squash: crouch });
        }
        drawHoop(c, 'front');
        // The dotted line: where Panda will fly if you let go now
        if (s.hold && !s.fly && !s.end) {
          const apex = apexFor(s.charge);
          const hy = hoopY(s.t + crossIn);
          const good = Math.abs(apex - hy) <= TUNE.pass;
          for (let x = body0.x + 16; x <= hoopX + 70; x += 14) {
            const y = arcY(x, apex);
            circle(c, x, y, x > hoopX - 6 && x < hoopX + 6 ? 6 : 4, good ? 'rgba(80,230,150,0.95)' : 'rgba(255,255,255,0.8)');
          }
          // The charge, as a little bar by the pedestal
          rrect(c, padX - 52, padTop - 120, 10, 110, 5);
          c.fillStyle = 'rgba(255,255,255,0.18)';
          c.fill();
          const h = 110 * s.charge;
          rrect(c, padX - 52, padTop - 10 - h, 10, h, 5);
          c.fillStyle = good ? '#50e696' : PAL.mango;
          c.fill();
        }
        // The hero, in the front row, cheering
        if (watcher) person(c, watcher, 44, H - 62, 150, s.end && s.end !== 'through' ? 'sad' : 'cheer', s.t + 1, { hat: g.hat });
        if (!s.hold && !s.fly && !s.end && g.elapsed < 1.2) text(c, g.tr({ en: 'hold = build up', fr: 'maintiens = élan' }), W / 2, H - 76, { size: 16, color: 'rgba(255,255,255,0.6)', shadow: false });
      },
      bot() {
        if (s.fly || s.end) return null;
        if (!s.hold) return s.t >= s.botAt ? { press: [W / 2, H / 2] } : null;
        // Let go a little early: a person sees the dotted line coming
        const lead = 0.11;
        const ahead = Math.min(1, s.charge + rate * lead);
        const need = hoopY(s.t + lead + crossIn);
        if (apexFor(ahead) <= need) return { release: [W / 2, H / 2] };
        return null;
      },
    };
  },
};
