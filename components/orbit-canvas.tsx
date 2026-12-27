'use client';

import { useEffect, useRef } from 'react';

import type { Body, Vec2 } from '@/lib/physics';
import { centerOfMass } from '@/lib/physics';

type Props = {
  bodies: Body[];
  selectedId: string;
  trails: Record<string, Vec2[]>;
  prediction: Vec2[];
  maxDistance: number;
  showVelocity: boolean;
  showCenter: boolean;
};

export function OrbitCanvas({
  bodies,
  selectedId,
  trails,
  prediction,
  maxDistance,
  showVelocity,
  showCenter,
}: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, rect.width);
      const height = Math.max(1, rect.height);
      if (
        canvas.width !== Math.round(width * ratio) ||
        canvas.height !== Math.round(height * ratio)
      ) {
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
      }
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.clearRect(0, 0, width, height);
      const center = { x: width / 2, y: height / 2 };
      // Extra canvas height should spread out orbits without enlarging bodies.
      const markerScale = Math.min(
        1,
        height / 320,
        Math.max(0.55, width / 900),
      );
      const scale =
        (Math.max(1, Math.min(width - 64, (height - 44) / 0.72)) * 0.5) /
        maxDistance;
      const project = (point: Vec2) => ({
        x: center.x + point.x * scale,
        y: center.y + point.y * scale * 0.72,
      });

      const background = context.createRadialGradient(
        center.x,
        center.y,
        20,
        center.x,
        center.y,
        Math.max(width, height) * 0.7,
      );
      background.addColorStop(0, '#171b46');
      background.addColorStop(0.52, '#0d1332');
      background.addColorStop(1, '#080c22');
      context.fillStyle = background;
      context.fillRect(0, 0, width, height);
      drawStars(context, width, height);

      const rings = width < 480 ? 3 : 5;
      context.font = '10px ui-monospace, SFMono-Regular, monospace';
      context.textAlign = 'left';
      for (let index = 1; index <= rings; index += 1) {
        const au = (maxDistance * index) / rings;
        context.beginPath();
        context.ellipse(
          center.x,
          center.y,
          au * scale,
          au * scale * 0.72,
          0,
          0,
          Math.PI * 2,
        );
        context.strokeStyle =
          index === rings ? 'rgba(137,153,218,.22)' : 'rgba(137,153,218,.105)';
        context.lineWidth = 1;
        context.stroke();
        context.fillStyle = 'rgba(190,203,231,.82)';
        if (index === rings) {
          context.fillStyle = '#b1bfdf';
          context.font = '12px ui-monospace, monospace';
          context.fillText(`Outer ring · ${formatAU(au)} AU`, 14, 18);
        }
      }

      for (const body of [...bodies].sort(
        (a, b) => Number(a.id === selectedId) - Number(b.id === selectedId),
      )) {
        const points = trails[body.id] ?? [];
        if (points.length < 2) continue;
        context.beginPath();
        points.forEach((point, index) => {
          const projected = project(point);
          if (index === 0) context.moveTo(projected.x, projected.y);
          else context.lineTo(projected.x, projected.y);
        });
        context.strokeStyle = `${body.color}78`;
        context.lineWidth = body.id === selectedId ? 2 : 1;
        context.stroke();
      }

      if (prediction.length > 1) {
        context.save();
        context.beginPath();
        context.setLineDash([6, 7]);
        prediction.forEach((point, index) => {
          const projected = project(point);
          if (index === 0) context.moveTo(projected.x, projected.y);
          else context.lineTo(projected.x, projected.y);
        });
        context.strokeStyle = 'rgba(103,232,249,.9)';
        context.lineWidth = 1.5;
        context.stroke();
        context.restore();
      }

      if (showCenter) {
        const point = project(centerOfMass(bodies));
        context.strokeStyle = '#f9a8d4';
        context.lineWidth = 1.5;
        context.beginPath();
        context.moveTo(point.x - 6, point.y);
        context.lineTo(point.x + 6, point.y);
        context.moveTo(point.x, point.y - 6);
        context.lineTo(point.x, point.y + 6);
        context.stroke();
        context.fillStyle = '#f9a8d4';
        context.font = '12px system-ui, sans-serif';
        context.fillText('balance point', point.x + 23, point.y - 19);
      }

      const ordered = [...bodies].sort(
        (a, b) => Number(a.id === selectedId) - Number(b.id === selectedId),
      );
      for (const body of ordered) {
        const point = project(body.position);
        const selected = body.id === selectedId;
        if (showVelocity && body.id !== 'sun')
          drawVelocity(context, point, body.velocity, body.color);
        const radius =
          (body.id === 'sun' ? 18 : body.visualRadius) * markerScale;
        const glow = context.createRadialGradient(
          point.x - radius * 0.25,
          point.y - radius * 0.25,
          1,
          point.x,
          point.y,
          radius * 2.2,
        );
        glow.addColorStop(0, '#fff');
        glow.addColorStop(0.16, body.color);
        glow.addColorStop(0.48, `${body.color}b8`);
        glow.addColorStop(1, `${body.color}00`);
        context.fillStyle = glow;
        context.beginPath();
        context.arc(point.x, point.y, radius * 2.2, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = body.color;
        context.beginPath();
        context.arc(point.x, point.y, radius, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = 'rgba(255,255,255,.24)';
        context.beginPath();
        context.arc(
          point.x - radius * 0.28,
          point.y - radius * 0.28,
          radius * 0.38,
          0,
          Math.PI * 2,
        );
        context.fill();
        if (selected) {
          context.strokeStyle = 'rgba(255,255,255,.94)';
          context.lineWidth = 2;
          context.beginPath();
          context.arc(point.x, point.y, radius + 5, 0, Math.PI * 2);
          context.stroke();
          context.fillStyle = 'rgba(8,12,32,.86)';
          const labelTop =
            point.y + radius + 30 > height
              ? point.y - radius - 28
              : point.y + radius + 9;
          context.fillRect(point.x - 30, labelTop, 60, 19);
          context.fillStyle = '#fff';
          context.font = '700 12px system-ui, sans-serif';
          context.textAlign = 'center';
          context.fillText(body.name, point.x, labelTop + 13);
          context.textAlign = 'left';
        }
      }
    };
    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [
    bodies,
    maxDistance,
    prediction,
    selectedId,
    showCenter,
    showVelocity,
    trails,
  ]);

  return (
    <canvas
      ref={canvasRef}
      className="size-full"
      aria-label="Live Newtonian gravity simulation"
    >
      Animated solar-system gravity simulation.
    </canvas>
  );
}

function drawStars(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
) {
  context.fillStyle = 'rgba(255,255,255,.58)';
  for (let index = 0; index < 90; index += 1) {
    const x = (((index * 83.37) % 100) / 100) * width;
    const y = (((index * 47.13 + 11) % 100) / 100) * height;
    const radius = index % 13 === 0 ? 1.2 : 0.55;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawVelocity(
  context: CanvasRenderingContext2D,
  point: Vec2,
  velocity: Vec2,
  color: string,
) {
  const magnitude = Math.hypot(velocity.x, velocity.y);
  if (!magnitude) return;
  const length = 18 + Math.min(50, magnitude * 3);
  const end = {
    x: point.x + (velocity.x / magnitude) * length,
    y: point.y + (velocity.y / magnitude) * length,
  };
  context.strokeStyle = color;
  context.lineWidth = 1.5;
  context.beginPath();
  context.moveTo(point.x, point.y);
  context.lineTo(end.x, end.y);
  context.stroke();
  context.fillStyle = color;
  context.beginPath();
  context.arc(end.x, end.y, 2.5, 0, Math.PI * 2);
  context.fill();
}

function formatAU(value: number) {
  if (value >= 10) return value.toFixed(0);
  if (value >= 1) return value.toFixed(1);
  return value.toFixed(2);
}
