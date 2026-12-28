const DURATION = 1500;
const COLORS = ['#e7b1c0', '#f3d0da', '#ffffff', '#e9edef', '#a9c8ea'];

const random = (min: number, max: number) => min + Math.random() * (max - min);

interface Shard {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  flip: number;
  flipSpeed: number;
  points: [number, number][];
  color: string;
  life: number;
}

/** Осколок вылетает из точки внутри камня по направлению от его центра */
function createShard(cx: number, cy: number, w: number, h: number, power: number): Shard {
  const angle = random(0, Math.PI * 2);
  const r = Math.sqrt(Math.random()) * 0.45;
  const speed = power * random(0.25, 1) ** 1.4;
  const size = random(4, 20);
  return {
    x: cx + Math.cos(angle) * r * w,
    y: cy + Math.sin(angle) * r * h,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    angle: random(0, Math.PI * 2),
    spin: random(-9, 9),
    flip: random(0, Math.PI * 2),
    flipSpeed: random(4, 14),
    points: [0, 1, 2].map(i => {
      const a = (i / 3) * Math.PI * 2 + random(-0.5, 0.5);
      return [Math.cos(a) * size * random(0.5, 1), Math.sin(a) * size];
    }),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    life: random(0.6, 1),
  };
}

/** Взрыв камня: вспышка, ударная волна и осколки. Холст лежит поверх страницы и убирает себя сам */
export function burst({ left, top, width, height }: DOMRect) {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio, 2);
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  canvas.style.cssText = `position:fixed;top:0;left:0;z-index:10;width:${w}px;height:${h}px;pointer-events:none`;
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);

  const cx = left + width / 2;
  const cy = top + height / 2;
  const reach = Math.max(w, h);
  const shards = Array.from({ length: 110 }, () => createShard(cx, cy, width, height, reach * 1.7));
  const sparks = Array.from({ length: 60 }, () => ({
    angle: random(0, Math.PI * 2),
    distance: reach * random(0.25, 0.8),
    length: random(12, 60),
    life: random(0.35, 0.7),
  }));

  const start = performance.now();
  let last = start;

  const frame = (now: number) => {
    const t = Math.max(0, now - start) / DURATION;
    const dt = Math.min(now - last, 40) / 1000;
    last = now;
    if (t >= 1) return canvas.remove();

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    // Вспышка
    const flash = Math.max(0, 1 - t / 0.3);
    if (flash > 0) {
      const radius = reach * (0.35 + t * 2);
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      light.addColorStop(0, `rgba(255, 246, 249, ${flash})`);
      light.addColorStop(0.25, `rgba(243, 208, 218, ${flash * 0.6})`);
      light.addColorStop(1, 'rgba(231, 177, 192, 0)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);
    }

    // Ударная волна, за ней вторая слабее
    for (const [delay, power] of [[0, 1], [0.07, 0.5]]) {
      const p = (t - delay) / 0.5;
      if (p <= 0 || p >= 1) continue;
      const eased = 1 - (1 - p) ** 3;
      ctx.beginPath();
      ctx.arc(cx, cy, eased * reach * 0.75, 0, Math.PI * 2);
      ctx.lineWidth = (1 - p) * 14 * power + 0.5;
      ctx.strokeStyle = `rgba(243, 208, 218, ${(1 - p) * 0.7 * power})`;
      ctx.stroke();
    }

    // Искры
    ctx.lineWidth = 1.4;
    for (const s of sparks) {
      const p = t / s.life;
      if (p >= 1) continue;
      const head = (1 - (1 - p) ** 3) * s.distance;
      const tail = Math.max(0, head - s.length * (1 - p));
      ctx.strokeStyle = `rgba(255, 240, 244, ${1 - p})`;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(s.angle) * tail, cy + Math.sin(s.angle) * tail);
      ctx.lineTo(cx + Math.cos(s.angle) * head, cy + Math.sin(s.angle) * head);
      ctx.stroke();
    }

    // Осколки: тормозят, вращаются и слегка падают
    ctx.globalCompositeOperation = 'source-over';
    const drag = Math.exp(-2.6 * dt);
    for (const s of shards) {
      s.vx *= drag;
      s.vy = s.vy * drag + 420 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.angle += s.spin * dt;
      s.flip += s.flipSpeed * dt;
      const alpha = Math.min(1, (1 - t / s.life) * 2);
      if (alpha <= 0) continue;
      const turn = Math.cos(s.flip);
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.scale(turn, 1);
      ctx.beginPath();
      for (const [x, y] of s.points) ctx.lineTo(x, y);
      ctx.closePath();
      // Грань вспыхивает, когда поворачивается к свету
      ctx.globalAlpha = alpha * (0.25 + 0.65 * Math.abs(turn));
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.restore();
    }

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
