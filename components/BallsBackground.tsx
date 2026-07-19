"use client";

import { useEffect, useRef } from "react";

type Ball = {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number; // current rotation (rolling)
};

export default function BallsBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let W = 0;
    let H = 0;
    let dpr = 1;
    let balls: Ball[] = [];
    let raf = 0;

    const seed = () => {
      const count = Math.max(9, Math.min(16, Math.round((W * H) / 70000)));
      balls = [];
      for (let i = 0; i < count; i++) {
        const r = 18 + Math.random() * 26;
        balls.push({
          x: r + Math.random() * (W - 2 * r),
          y: r + Math.random() * (H - 2 * r),
          vx: (Math.random() - 0.5) * 1.6,
          vy: (Math.random() - 0.5) * 1.6,
          r,
          rot: Math.random() * Math.PI * 2,
        });
      }
    };

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      canvas.style.width = `${W}px`;
      canvas.style.height = `${H}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seed();
    };

    // regular pentagon vertices
    const pent = (cx: number, cy: number, rad: number, rot: number) => {
      const pts: [number, number][] = [];
      for (let i = 0; i < 5; i++) {
        const a = rot - Math.PI / 2 + (i * 2 * Math.PI) / 5;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      return pts;
    };

    const fillPoly = (pts: [number, number][], color: string) => {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    };

    const drawSoccerBall = (b: Ball) => {
      const { x, y, r, rot } = b;

      // drop shadow for depth on the dark bg
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = "#f4f4f4";
      ctx.fill();
      ctx.restore();

      // clip everything to the ball circle
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.clip();

      // white base with soft top-left highlight
      const g = ctx.createRadialGradient(
        x - r * 0.35,
        y - r * 0.4,
        r * 0.1,
        x,
        y,
        r
      );
      g.addColorStop(0, "#ffffff");
      g.addColorStop(0.7, "#ededed");
      g.addColorStop(1, "#cfcfcf");
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);

      // central black pentagon
      const cPent = pent(x, y, r * 0.36, rot);
      fillPoly(cPent, "#141414");

      // seams from each central vertex out to the rim
      ctx.strokeStyle = "#141414";
      ctx.lineWidth = Math.max(1.2, r * 0.055);
      ctx.lineCap = "round";
      for (const [vx, vy] of cPent) {
        const a = Math.atan2(vy - y, vx - x);
        ctx.beginPath();
        ctx.moveTo(vx, vy);
        ctx.lineTo(x + Math.cos(a) * r * 1.15, y + Math.sin(a) * r * 1.15);
        ctx.stroke();
      }

      // 5 edge pentagons at the rim (offset 36° between the seams)
      for (let i = 0; i < 5; i++) {
        const a = rot - Math.PI / 2 + (i * 2 * Math.PI) / 5 + Math.PI / 5;
        const ex = x + Math.cos(a) * r * 0.98;
        const ey = y + Math.sin(a) * r * 0.98;
        const ePent = pent(ex, ey, r * 0.3, a + Math.PI); // point inward
        fillPoly(ePent, "#141414");
      }

      // subtle spherical shading so it doesn't look flat
      const shade = ctx.createRadialGradient(
        x - r * 0.4,
        y - r * 0.45,
        r * 0.2,
        x,
        y,
        r
      );
      shade.addColorStop(0, "rgba(255,255,255,0.18)");
      shade.addColorStop(0.6, "rgba(0,0,0,0)");
      shade.addColorStop(1, "rgba(0,0,0,0.28)");
      ctx.fillStyle = shade;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);

      ctx.restore();

      // crisp rim
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,0,0,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
    };

    // elastic collision between two equal-mass circles
    const collide = (a: Ball, b: Ball) => {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);
      const min = a.r + b.r;
      if (dist === 0 || dist >= min) return;

      const nx = dx / dist;
      const ny = dy / dist;
      const overlap = (min - dist) / 2;
      a.x -= nx * overlap;
      a.y -= ny * overlap;
      b.x += nx * overlap;
      b.y += ny * overlap;
      const rvx = b.vx - a.vx;
      const rvy = b.vy - a.vy;
      const vn = rvx * nx + rvy * ny;
      if (vn > 0) return;
      a.vx += vn * nx;
      a.vy += vn * ny;
      b.vx -= vn * nx;
      b.vy -= vn * ny;
    };

    const step = () => {
      ctx.clearRect(0, 0, W, H);

      for (const b of balls) {
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vx * 0.012 + b.vy * 0.004; // roll with motion
        if (b.x - b.r < 0) {
          b.x = b.r;
          b.vx = Math.abs(b.vx);
        } else if (b.x + b.r > W) {
          b.x = W - b.r;
          b.vx = -Math.abs(b.vx);
        }
        if (b.y - b.r < 0) {
          b.y = b.r;
          b.vy = Math.abs(b.vy);
        } else if (b.y + b.r > H) {
          b.y = H - b.r;
          b.vy = -Math.abs(b.vy);
        }
      }
      for (let i = 0; i < balls.length; i++) {
        for (let j = i + 1; j < balls.length; j++) collide(balls[i], balls[j]);
      }
      for (const b of balls) drawSoccerBall(b);

      raf = requestAnimationFrame(step);
    };

    resize();
    window.addEventListener("resize", resize);

    if (reduced) {
      for (const b of balls) drawSoccerBall(b);
    } else {
      raf = requestAnimationFrame(step);
    }

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="balls-bg" aria-hidden />;
}
