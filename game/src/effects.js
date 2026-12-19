// Particle bursts: gold sparks through a ring, crate confetti, landing dust
// and the exhaust trail that streams behind the courier at full throttle.
import { project } from "./camera.js";

export function createEffects() {
  const particles = [];
  return {
    burst(x, y, z, colour, count = 42, spread = 26) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = (0.3 + Math.random() * 0.7) * spread;
        particles.push({
          x, y, z,
          vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 + 6, vz: (Math.random() - 0.5) * v,
          life: 0.9 + Math.random() * 0.7, age: 0, colour,
          size: 2 + Math.random() * 3.4,
        });
      }
    },
    dust(x, y, z) {
      for (let i = 0; i < 26; i++) {
        particles.push({
          x: x + (Math.random() - 0.5) * 14, y: y + 1, z: z + (Math.random() - 0.5) * 14,
          vx: (Math.random() - 0.5) * 16, vy: 3 + Math.random() * 6,
          vz: (Math.random() - 0.5) * 16,
          life: 1.1 + Math.random() * 0.8, age: 0,
          colour: "216,198,160", size: 5 + Math.random() * 8,
        });
      }
    },
    exhaust(plane) {
      if (plane.throttle < 0.25 || Math.random() > 0.65) return;
      particles.push({
        x: plane.x - Math.sin(plane.heading) * 8,
        y: plane.y - 1.5,
        z: plane.z - Math.cos(plane.heading) * 8,
        vx: (Math.random() - 0.5) * 2, vy: 0.6, vz: (Math.random() - 0.5) * 2,
        life: 0.7, age: 0, colour: "235,240,245", size: 2.4,
      });
    },
    step(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.age += dt;
        if (p.age >= p.life) { particles.splice(i, 1); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vy -= 4.5 * dt;
      }
    },
    draw(ctx, cam) {
      for (const p of particles) {
        const s = project(cam, p.x, p.y, p.z);
        if (!s) continue;
        const fade = 1 - p.age / p.life;
        ctx.fillStyle = `rgba(${p.colour},${(fade * 0.9).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, Math.max(0.8, p.size * s.scale * 2.2), 0, 6.283);
        ctx.fill();
      }
    },
  };
}
