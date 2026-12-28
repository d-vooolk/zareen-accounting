const DURATION = 1300;
const COLORS = ['#ffffff', '#ffffff', '#e9edef', '#c9dcea', '#a9c8ea', '#e6c9a4'];

const random = (min: number, max: number) => min + Math.random() * (max - min);

interface Splinter {
  /** Направление полёта, оно же направление острия */
  cos: number;
  sin: number;
  /** Откуда вылетает и сколько пролетит, от центра камня */
  from: number;
  distance: number;
  length: number;
  width: number;
  color: string;
  life: number;
}

/** Острый осколок: чем дальше летит, тем он длиннее и тоньше */
function createSplinter(reach: number): Splinter {
  const angle = random(0, Math.PI * 2);
  const far = Math.random() ** 1.6;
  return {
    cos: Math.cos(angle),
    sin: Math.sin(angle),
    from: random(4, 30),
    distance: reach * (0.12 + far * 0.75),
    length: random(14, 40) + far * 90,
    width: random(1.2, 4.2) * (1 - far * 0.4),
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    life: random(0.45, 1),
  };
}

/** Резкий вылет и долгое торможение */
const easeOut = (p: number) => 1 - (1 - p) ** 4;

/** Взрыв камня: вспышка, ударная волна, острые осколки и пыль. Холст лежит поверх страницы и убирает себя сам */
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
  const splinters = Array.from({ length: 190 }, () => createSplinter(reach));
  const dust = Array.from({ length: 140 }, () => ({
    angle: random(0, Math.PI * 2),
    distance: reach * random(0.05, 0.6),
    size: random(0.5, 1.5),
    life: random(0.5, 1),
    blink: random(20, 50),
  }));

  const start = performance.now();

  const frame = (now: number) => {
    const t = Math.max(0, now - start) / DURATION;
    if (t >= 1) return canvas.remove();

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'lighter';

    // Вспышка
    const flash = Math.max(0, 1 - t / 0.3);
    if (flash > 0) {
      const radius = reach * (0.35 + t * 2);
      const light = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      light.addColorStop(0, `rgba(250, 253, 255, ${flash})`);
      light.addColorStop(0.25, `rgba(201, 220, 234, ${flash * 0.6})`);
      light.addColorStop(1, 'rgba(169, 200, 234, 0)');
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
      ctx.lineWidth = (1 - p) * 5 * power + 0.4;
      ctx.strokeStyle = `rgba(201, 220, 234, ${(1 - p) * 0.7 * power})`;
      ctx.stroke();
    }

    // Острые осколки: вытянутый ромб, самый широкий ближе к переднему острию
    for (const s of splinters) {
      const p = t / s.life;
      if (p >= 1) continue;
      const head = s.from + easeOut(p) * s.distance;
      // На скорости осколок вытянут, к концу полёта сжимается в искру
      const length = Math.min(head, s.length * (0.25 + 0.75 * (1 - p) ** 2));
      const half = (s.width * (1 - p * 0.6)) / 2;
      const belly = head - length * 0.3;
      const tail = head - length;
      ctx.globalAlpha = Math.min(1, (1 - p) * 1.8);
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.moveTo(cx + s.cos * head, cy + s.sin * head);
      ctx.lineTo(cx + s.cos * belly - s.sin * half, cy + s.sin * belly + s.cos * half);
      ctx.lineTo(cx + s.cos * tail, cy + s.sin * tail);
      ctx.lineTo(cx + s.cos * belly + s.sin * half, cy + s.sin * belly - s.cos * half);
      ctx.fill();
    }

    // Алмазная пыль мерцает на месте взрыва
    ctx.fillStyle = '#ffffff';
    for (const d of dust) {
      const p = t / d.life;
      if (p >= 1) continue;
      const r = easeOut(p) * d.distance;
      ctx.globalAlpha = (1 - p) * (0.55 + 0.45 * Math.sin(t * d.blink));
      ctx.fillRect(cx + Math.cos(d.angle) * r, cy + Math.sin(d.angle) * r, d.size, d.size);
    }
    ctx.globalAlpha = 1;

    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
