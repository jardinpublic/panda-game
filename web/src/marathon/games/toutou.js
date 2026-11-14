// Come on doggy (world 10): at night under the streetlights, Mamar walks Panda
// on a leash, on all fours, tongue out: "Bon allez toutou, y'est l'heure de
// faire la pisse !" (his own recording, played by core/voice.js when the
// bubble shows). Panda sniffs and drifts towards the wrong spots (Babar's
// bagnole, the bin) and every now and then yanks after a smell ("sniff sniff"
// first). DRAG the leash to keep him at the lamppost: when his bladder is
// full he lifts his leg wherever he is. Lamppost = good doggy. Anywhere else:
// lose. Cartoon only: a little "pssshhh" and a small puddle.

import { person, head, madras, rrect, circle, ellipse, vgrad, text, OUTFITS, PAL } from '../art.js';
import { handOf } from './lighter.js';

const DOG = 1.3; // Panda on all fours, drawn bigger
const REAR = 58;
const HEAD = { x: 46, y: -74 }; // head centre, before the DOG scale // from his middle to his back leg (the one that lifts)

/** Tuning (speeds in units per second). */
const TUNE = {
  pull: 300, // the leash: how fast Panda follows your finger at most (× √speed)
  spring: 9, // leash stiffness
  drift: 60, // Panda creeping towards a smell (× speed)
  yank: 360, // a yank after a smell (× √speed), decays
  yankDecay: 6,
  yankGap: [0.7, 0.6], // seconds between yanks (÷ speed): min, random range
  sniff: 0.3, // "sniff sniff" before the yank
  calm: 0.6, // no yank in the last seconds before he lifts his leg
  lift: 0.62, // when the bladder is full, as a share of the game's length
  lifting: 0.45, // the leg goes up (he no longer moves): the tell
  near: 40, // close enough to the lamppost
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default {
  id: 'toutou',
  world: 'w10',
  input: 'drag',
  base: 5,
  min: 3.2,
  survive: false,
  verb: { en: 'TO THE LAMPPOST!', fr: 'AU RÉVERBÈRE !' },
  title: { en: 'Come on doggy!', fr: 'Allez toutou !' },
  howto: {
    en: 'Mamar walks Panda on a leash. Drag to steer him to the lamppost before he lifts his leg!',
    fr: 'Mamar promène Panda en laisse. Fais glisser pour l’emmener au réverbère avant qu’il lève la patte !',
  },
  winLine: { en: 'Right on the lamppost!', fr: 'Pile sur eul’ réverbère !' },
  rival: ['babar', 'victor'],
  rivalLine: { en: 'My car needed a wash anyway…', fr: 'Ma caisse avait besoin d’un lavage, en plus…' },
  loseLine: { en: 'Hoho… there’s a puddle.', fr: 'Hoho… y’a une flaque.' },
  create(g) {
    const { W, H } = g;
    const sp = g.speed;
    const ground = H * 0.78; // the pavement, where Panda's hands and knees are
    const right = g.random() < 0.5;
    const postX = right ? 336 : 64;
    const carX = right ? 92 : 308; // the car's middle; its back wheel is the spot
    const wheelX = right ? carX + 38 : carX - 38;
    const binX = right ? 196 : 204;
    const spots = [
      { x: wheelX, what: 'car' },
      { x: binX, what: 'bin' },
    ];
    const side = right ? -1 : 1; // Mamar walks on this side of Panda, away from the lamppost
    const spot = postX + side * REAR; // where Panda's middle goes so his back leg is at the post
    const watcher = g.hero !== 'panda' && g.hero !== 'mamar' ? g.hero : null;
    const liftAt = g.duration * TUNE.lift;
    const s = {
      t: 0,
      x: 200 + (right ? -10 : 10),
      v: 0, // yank velocity
      dir: right ? -1 : 1, // which way he faces
      smell: g.random() < 0.5 ? 0 : 1,
      next: (TUNE.yankGap[0] * 0.7 + g.random() * TUNE.yankGap[1]) / sp,
      sniffT: -1,
      finger: null,
      mamarX: right ? 60 : 340, // a leash length away, on the side away from the lamppost
      phase: 'walk', // walk | lift | done
      pt: 0,
      result: null,
      said: false,
      puddle: 0,
      walkT: 0,
    };

    function spotName(x) {
      if (Math.abs(x - postX) <= TUNE.near) return 'post';
      if (Math.abs(x - wheelX) <= 46) return 'car';
      if (Math.abs(x - binX) <= 36) return 'bin';
      return 'pavement';
    }

    function decide() {
      s.phase = 'done';
      s.result = spotName(s.x - s.dir * REAR); // where his back leg is
      const mx = s.mamarX;
      const my = ground - 190;
      if (s.result === 'post') {
        g.sfx.good();
        g.fx.burst(postX, ground - 120, { kind: 'confetti', n: 28 });
        g.say(mx, my, g.tr({ en: 'Good doggy!', fr: 'Bon toutou !' }), 1.6);
        g.win();
        return;
      }
      g.sfx.bad();
      g.fx.shake(8);
      const lines = {
        car: { en: 'Not on Babar’s car!', fr: 'Pas sur la caisse à Babar !' },
        bin: { en: 'On the bin… really?', fr: 'Sur la poubelle… sérieux ?' },
        pavement: { en: 'In the middle of the pavement?!', fr: 'Au milieu du trottoir ?!' },
      };
      g.say(mx, my, g.tr(lines[s.result]), 1.8);
      g.lose();
    }

    /** Panda on all fours, facing dir, hands and knees on the ground at x. */
    function drawDoggy(c, x, t, dir, lifting) {
      const o = OUTFITS.panda;
      const walking = s.phase === 'walk' && (Math.abs(s.v) > 20 || (s.finger !== null && Math.abs(s.finger - s.x) > 8));
      const step = walking ? Math.sin(t * 16) : 0;
      ellipse(c, x, ground + 2, 54 * DOG, 9 * DOG, 'rgba(20,10,40,0.25)');
      c.save();
      c.translate(x, ground);
      c.scale(dir * DOG, DOG);
      c.lineCap = 'round';
      // Back legs: knees on the ground, shins behind (one lifts at the end)
      c.strokeStyle = o.legs;
      c.lineWidth = 15;
      const lift = lifting;
      c.beginPath();
      c.moveTo(-30, -40);
      c.lineTo(-34 + step * 4, -4);
      c.lineTo(-56 + step * 4, -4);
      c.stroke();
      c.save();
      c.translate(-30, -40);
      c.rotate(lift * 1.5); // the back leg lifts, up and back
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(-2 - step * 4, 36);
      c.lineTo(-24 - step * 4, 36);
      c.stroke();
      ellipse(c, -28 - step * 4, 36, 9, 5, '#f4f1ea');
      c.restore();
      ellipse(c, -60 + step * 4, -4, 9, 5, '#f4f1ea');
      // Torso, horizontal, in his madras shirt
      c.save();
      rrect(c, -44, -66, 82, 36, 16);
      c.clip();
      c.fillStyle = madras(c);
      c.fillRect(-44, -66, 82, 36);
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(-44, -66, 82, 10);
      c.fillStyle = 'rgba(0,0,0,0.12)';
      c.fillRect(-44, -40, 82, 10);
      c.restore();
      // Arms straight down to the hands
      c.strokeStyle = '#f0a92b';
      c.lineWidth = 12;
      for (const [ax, sw] of [[22, -step], [32, step]]) {
        c.beginPath();
        c.moveTo(ax, -50);
        c.lineTo(ax + 4 + sw * 6, -4);
        c.stroke();
        circle(c, ax + 4 + sw * 6, -4, 6, o.skin);
      }
      // Collar and head, tongue out
      // (the head sits on his shoulders, chin over the collar, like person() does)
      rrect(c, 24, -72, 10, 26, 4);
      c.fillStyle = PAL.hibiscus;
      c.fill();
      circle(c, 32, -52, 3.5, '#ffd166');
      const pant = walking || s.phase === 'walk' ? Math.sin(t * 18) * 2 : 0;
      head(c, 'panda', HEAD.x, HEAD.y, 66, { rot: 0.12 });
      ellipse(c, HEAD.x + 3, HEAD.y + 23 + pant, 4, 7, '#ff7a93'); // tongue out, from his mouth
      c.restore();
    }

    function drawStreet(c) {
      // Night sky, a row of houses with lit windows
      c.fillStyle = vgrad(c, 0, ground, ['#0f1638', '#26305e', '#3c3a6a']);
      c.fillRect(0, 0, W, ground);
      circle(c, 330, 120, 22, '#f6f0d8');
      circle(c, 338, 114, 22, '#26305e');
      const houses = [[-10, 230, '#3a3358'], [120, 270, '#433c63'], [250, 240, '#3a3358']];
      for (const [hx, ht, col] of houses) {
        const top = ground - 120 - ht * 0.6;
        rrect(c, hx, top, 150, ground - top, 6);
        c.fillStyle = col;
        c.fill();
        c.fillStyle = '#2a2440';
        c.beginPath();
        c.moveTo(hx - 8, top + 4);
        c.lineTo(hx + 75, top - 46);
        c.lineTo(hx + 158, top + 4);
        c.closePath();
        c.fill();
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) {
            const lit = (hx + i * 3 + j) % 2 === 0;
            rrect(c, hx + 24 + i * 70, top + 26 + j * 70, 34, 40, 4);
            c.fillStyle = lit ? 'rgba(255,210,120,0.85)' : 'rgba(20,20,40,0.6)';
            c.fill();
          }
        }
      }
      // The hero at a lit window, watching
      if (watcher) {
        const wx = 120 + 24 + 35 + 17;
        const wy = ground - 120 - 270 * 0.6 + 26 + 20;
        rrect(c, wx - 17 - 35, wy - 20, 34, 40, 4);
        c.fillStyle = 'rgba(255,210,120,0.95)';
        c.fill();
        c.save();
        rrect(c, wx - 17 - 35, wy - 20, 34, 40, 4);
        c.clip();
        head(c, watcher, wx - 35, wy + 6, 40, { hat: g.hat });
        c.restore();
      }
      // The road behind the pavement
      c.fillStyle = '#2b2d3a';
      c.fillRect(0, ground - 70, W, 40);
      c.fillStyle = 'rgba(255,255,255,0.35)';
      for (let x = 10; x < W; x += 60) c.fillRect(x, ground - 52, 30, 4);
      // The pavement
      c.fillStyle = vgrad(c, ground - 30, H, ['#8d8a9a', '#6f6c80']);
      c.fillRect(0, ground - 30, W, H - ground + 30);
      c.fillStyle = '#a9a6b6';
      c.fillRect(0, ground - 32, W, 6);
      c.strokeStyle = 'rgba(40,36,60,0.25)';
      c.lineWidth = 2;
      for (let x = 0; x < W; x += 64) {
        c.beginPath();
        c.moveTo(x, ground - 26);
        c.lineTo(x - 30, H);
        c.stroke();
      }
    }

    function drawCar(c) {
      // A small red hatchback, parked against the kerb
      const y = ground - 34;
      ellipse(c, carX, y + 2, 84, 8, 'rgba(10,10,20,0.35)');
      c.save();
      c.translate(carX, y);
      c.scale(right ? -1 : 1, 1);
      rrect(c, -82, -54, 164, 40, 14);
      c.fillStyle = vgrad(c, -54, -14, ['#e8434e', '#b22834']);
      c.fill();
      c.beginPath();
      c.moveTo(-50, -54);
      c.lineTo(-30, -88);
      c.lineTo(40, -88);
      c.lineTo(70, -54);
      c.closePath();
      c.fillStyle = '#c73340';
      c.fill();
      c.fillStyle = 'rgba(160,210,240,0.75)';
      c.beginPath();
      c.moveTo(-40, -56);
      c.lineTo(-26, -82);
      c.lineTo(2, -82);
      c.lineTo(2, -56);
      c.closePath();
      c.fill();
      c.beginPath();
      c.moveTo(8, -56);
      c.lineTo(8, -82);
      c.lineTo(36, -82);
      c.lineTo(58, -56);
      c.closePath();
      c.fill();
      circle(c, 78, -40, 5, '#ffe9a8');
      for (const wx of [-48, 50]) {
        circle(c, wx, -12, 17, '#1c1c24');
        circle(c, wx, -12, 7, '#b8bcc8');
      }
      c.restore();
    }

    function drawBin(c) {
      const y = ground - 4;
      ellipse(c, binX, y + 2, 24, 6, 'rgba(10,10,20,0.3)');
      rrect(c, binX - 20, y - 62, 40, 62, 6);
      c.fillStyle = vgrad(c, y - 62, y, ['#3f8f5a', '#2a6a40']);
      c.fill();
      rrect(c, binX - 24, y - 70, 48, 12, 5);
      c.fillStyle = '#2a6a40';
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.15)';
      c.fillRect(binX - 14, y - 54, 6, 46);
    }

    function drawPost(c) {
      const base = ground - 2;
      const top = ground - 330;
      // Its light on the pavement
      const glow = c.createRadialGradient(postX, base - 10, 10, postX, base - 10, 120);
      glow.addColorStop(0, 'rgba(255,220,140,0.35)');
      glow.addColorStop(1, 'rgba(255,220,140,0)');
      c.fillStyle = glow;
      c.fillRect(postX - 130, base - 140, 260, 160);
      ellipse(c, postX, base + 2, 22, 6, 'rgba(10,10,20,0.35)');
      rrect(c, postX - 14, base - 30, 28, 30, 6);
      c.fillStyle = '#2c3346';
      c.fill();
      c.fillStyle = '#3a4258';
      c.fillRect(postX - 5, top, 10, base - top - 28);
      c.strokeStyle = '#3a4258';
      c.lineWidth = 8;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(postX, top + 6);
      c.quadraticCurveTo(postX, top - 20, postX + (right ? -36 : 36), top - 14);
      c.stroke();
      const lx = postX + (right ? -40 : 40);
      rrect(c, lx - 16, top - 16, 32, 16, 6);
      c.fillStyle = '#2c3346';
      c.fill();
      const cone = c.createLinearGradient(0, top, 0, base);
      cone.addColorStop(0, 'rgba(255,226,150,0.35)');
      cone.addColorStop(1, 'rgba(255,226,150,0)');
      c.fillStyle = cone;
      c.beginPath();
      c.moveTo(lx - 14, top);
      c.lineTo(lx + 14, top);
      c.lineTo(lx + 80, base);
      c.lineTo(lx - 80, base);
      c.closePath();
      c.fill();
      ellipse(c, lx, top + 2, 14, 5, '#fff3c4');
    }

    return {
      update(dt) {
        s.t += dt;
        if (!s.said && s.t > 0.05) {
          s.said = true;
          // Mamar's line, in his own recording
          g.say(s.mamarX, ground - 196, g.tr({ en: 'Right, come on doggy, it’s wee-wee time!', fr: 'Bon allez toutou, y’est l’heure de faire la pisse !' }), 2.2);
        }
        if (s.phase === 'done') {
          s.puddle = Math.min(1, s.puddle + dt * 1.6);
          return;
        }
        if (g.done) {
          s.phase = 'done';
          return;
        }
        s.pt += dt;
        if (s.phase === 'lift') {
          if (s.pt >= TUNE.lifting) decide();
          return;
        }
        // Walking: sniffing towards a smell, yanks, the leash
        const target = spots[s.smell].x;
        let vel = Math.sign(target - s.x) * Math.min(TUNE.drift * sp, Math.abs(target - s.x) * 4);
        if (s.finger !== null) vel += clamp((s.finger - s.x) * TUNE.spring, -TUNE.pull * Math.sqrt(sp), TUNE.pull * Math.sqrt(sp));
        s.v *= Math.exp(-TUNE.yankDecay * dt);
        const calm = s.t > liftAt - TUNE.calm;
        if (!calm) {
          s.next -= dt;
          if (s.next <= TUNE.sniff && s.sniffT < 0) {
            s.sniffT = 0;
            s.smell = g.random() < 0.5 ? 0 : 1;
            g.sfx.tick();
          }
          if (s.next <= 0) {
            s.v = Math.sign(spots[s.smell].x - s.x || 1) * TUNE.yank * Math.sqrt(sp);
            s.next = (TUNE.yankGap[0] + g.random() * TUNE.yankGap[1]) / sp;
            s.sniffT = -1;
            g.sfx.whoosh();
          }
        }
        if (s.sniffT >= 0) s.sniffT += dt;
        const step = (vel + s.v) * dt;
        s.x = clamp(s.x + step, 60, W - 60);
        if (Math.abs(step) > 0.3) {
          s.dir = Math.sign(step);
          s.walkT += dt;
        }
        // Mamar follows, a leash length behind
        const want = s.x + side * 130;
        s.mamarX += (clamp(want, 30, W - 30) - s.mamarX) * Math.min(1, dt * 5);
        if (s.t >= liftAt) {
          s.phase = 'lift';
          s.dir = side; // turns to Mamar, back leg towards the lamppost
          s.pt = 0;
          g.sfx.click();
        }
      },
      press(x) {
        s.finger = x;
      },
      move(x) {
        if (s.finger !== null) s.finger = x;
      },
      release() {
        s.finger = null;
      },
      draw(c) {
        drawStreet(c);
        drawCar(c);
        drawBin(c);
        drawPost(c);
        // Mamar, a step back on the pavement, and the leash
        const mFeet = ground - 18;
        const MAMAR = 168;
        const mFlip = s.dir < 0;
        const mPose = s.result === 'post' ? 'cheer' : s.result ? 'sad' : 'idle';
        const mT = s.walkT * 0.6 + s.t * 0.2;
        person(c, 'mamar', s.mamarX, mFeet, MAMAR, mPose, mT, { flip: mFlip });
        const hand = handOf('mamar', s.mamarX, mFeet, MAMAR, mPose, mT, mFlip);
        const collar = [s.x + s.dir * 29 * DOG, ground - 60 * DOG];
        const lift = s.phase === 'lift' ? Math.min(1, s.pt / TUNE.lifting) : s.phase === 'done' ? 1 : 0;
        // The puddle and the stream (cartoon, discreet)
        if (s.phase === 'done' && s.result) {
          const px = s.result === 'post' ? postX : s.x - s.dir * REAR;
          ellipse(c, px, ground + 4, 30 * s.puddle, 6 * s.puddle, 'rgba(250,214,80,0.55)');
          if (s.puddle < 1) text(c, 'pssshhh', s.x - s.dir * 80, ground - 90, { size: 16, color: '#ffe27a', shadow: false });
        }
        drawDoggy(c, s.x, s.walkT, s.dir, lift);
        // The leash, a little slack
        c.save();
        c.strokeStyle = '#e83a4a';
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(hand[0], hand[1]);
        const sag = 30 - clamp(Math.abs(hand[0] - collar[0]) - 60, 0, 30);
        c.quadraticCurveTo((hand[0] + collar[0]) / 2, Math.max(hand[1], collar[1]) + sag, collar[0], collar[1]);
        c.stroke();
        c.restore();
        // Sniff sniff (the tell before a yank) and the bladder
        if (s.phase === 'walk' && s.sniffT >= 0) text(c, g.tr({ en: 'sniff sniff', fr: 'snif snif' }), s.x + s.dir * 70, ground - 120, { size: 16, color: '#ffffff', shadow: false });
        if (s.phase !== 'done') {
          const full = clamp(s.t / liftAt, 0, 1);
          const bx = s.x - 8;
          const by = ground - 175;
          rrect(c, bx - 28, by, 56, 10, 5);
          c.fillStyle = 'rgba(255,255,255,0.25)';
          c.fill();
          rrect(c, bx - 28, by, 56 * full, 10, 5);
          c.fillStyle = full > 0.85 ? PAL.hibiscus : '#ffd84a';
          c.fill();
          circle(c, bx - 38, by + 5, 7, '#ffd84a');
        }
        if (s.phase === 'lift') text(c, '!', s.x, ground - 200, { size: 34, color: PAL.mango, stroke: '#ffffff' });
        // Where to go
        if (s.phase === 'walk') {
          const bounce = Math.abs(Math.sin(s.t * 5)) * 8;
          text(c, '▼', postX, ground - 350 - bounce, { size: 22, color: '#ffe27a', shadow: false });
        }
        if (s.finger === null && s.phase === 'walk' && g.elapsed < 1.2) text(c, g.tr({ en: 'drag = leash', fr: 'glisse = laisse' }), W / 2, H - 76, { size: 16, color: 'rgba(255,255,255,0.7)', shadow: false });
      },
      bot() {
        if (s.phase !== 'walk') return null;
        if (s.finger === null) return { press: [spot, ground] };
        return null;
      },
    };
  },
};
