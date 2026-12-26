import React, { useRef, useEffect } from 'react';
import { ChakraData } from '../types';

interface SacredGeometryCanvasProps {
  chakra: ChakraData;
  isSoundActive: boolean;
}

export const SacredGeometryCanvas: React.FC<SacredGeometryCanvasProps> = ({
  chakra,
  isSoundActive
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let angle = 0;
    const particleCount = 45;

    // Petals mapping for each chakra in classical Vedic tradition
    const chakraPetals: Record<string, number> = {
      root: 4,
      sacral: 6,
      solar: 10,
      heart: 12,
      throat: 16,
      thirdeye: 2,
      crown: 1000 // Rendered as intricate multi-ring lotus
    };

    const petals = chakraPetals[chakra.id] || 8;

    // Procedural glowing particles
    const particles = Array.from({ length: particleCount }).map(() => ({
      dist: Math.random() * 110 + 20,
      speed: (Math.random() * 0.008 + 0.003) * (Math.random() > 0.5 ? 1 : -1),
      currentAngle: Math.random() * Math.PI * 2,
      size: Math.random() * 2.5 + 1,
      alpha: Math.random() * 0.7 + 0.3
    }));

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const cx = width / 2;
      const cy = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Rotation speed boosted when sound bath active
      const rotSpeed = isSoundActive ? 0.012 : 0.005;
      angle += rotSpeed;

      // 1. Draw central glowing aura core
      const pulse = Math.sin(angle * 2) * (isSoundActive ? 18 : 8);
      const gradient = ctx.createRadialGradient(cx, cy, 5, cx, cy, 80 + pulse);
      gradient.addColorStop(0, `${chakra.color}66`);
      gradient.addColorStop(0.5, `${chakra.color}22`);
      gradient.addColorStop(1, 'transparent');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(cx, cy, 90 + pulse, 0, Math.PI * 2);
      ctx.fill();

      // 2. Draw Sacred Geometry Sacred Mandala Rings
      ctx.save();
      ctx.translate(cx, cy);

      // Concentric circles
      [35, 65, 95].forEach((radius, i) => {
        ctx.strokeStyle = `${chakra.color}${i === 1 ? '55' : '30'}`;
        ctx.lineWidth = i === 1 ? 1.5 : 1;
        ctx.beginPath();
        ctx.arc(0, 0, radius + (isSoundActive ? Math.sin(angle * 3 + i) * 3 : 0), 0, Math.PI * 2);
        ctx.stroke();
      });

      // Mandala Petals
      const petalRays = petals > 100 ? 24 : petals;
      for (let i = 0; i < petalRays; i++) {
        const step = (Math.PI * 2) / petalRays;
        const currentA = angle + i * step;

        ctx.strokeStyle = `${chakra.color}77`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();

        // Bezier Petal Loop
        const petalLen = isSoundActive ? 95 + Math.sin(angle * 4 + i) * 8 : 85;
        const x1 = Math.cos(currentA) * petalLen;
        const y1 = Math.sin(currentA) * petalLen;
        const ctrlX = Math.cos(currentA + step * 0.4) * (petalLen * 0.7);
        const ctrlY = Math.sin(currentA + step * 0.4) * (petalLen * 0.7);

        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(ctrlX, ctrlY, x1, y1);
        ctx.stroke();
      }

      // Counter-rotating interior star / diamond
      ctx.rotate(-angle * 1.5);
      const innerSides = 6;
      ctx.beginPath();
      for (let i = 0; i <= innerSides; i++) {
        const a = (i * 2 * Math.PI) / innerSides;
        const r = 24 + Math.sin(angle * 3) * 4;
        const px = Math.cos(a) * r;
        const py = Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = `${chakra.color}aa`;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Seed Mantra in center
      ctx.rotate(angle * 1.5); // restore rotation for legible text
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(chakra.mantra, 0, 0);

      ctx.restore();

      // 3. Draw Orbiting Prana Life-Force Particles
      particles.forEach((p) => {
        p.currentAngle += p.speed * (isSoundActive ? 1.6 : 1);
        const px = cx + Math.cos(p.currentAngle) * (p.dist + (isSoundActive ? Math.sin(angle * 3) * 10 : 0));
        const py = cy + Math.sin(p.currentAngle) * (p.dist + (isSoundActive ? Math.sin(angle * 3) * 10 : 0));

        ctx.fillStyle = `${chakra.color}${Math.floor(p.alpha * 255).toString(16).padStart(2, '0')}`;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [chakra.id, chakra.color, chakra.mantra, isSoundActive]);

  return (
    <div className="relative flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={250}
        height={250}
        className="w-56 h-56 sm:w-64 sm:h-64 rounded-full transition-transform duration-700"
      />
    </div>
  );
};
