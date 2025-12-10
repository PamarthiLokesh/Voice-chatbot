import React, { useEffect, useRef } from 'react';

interface VisualizerProps {
  inputVolume: number;
  outputVolume: number;
  isActive: boolean;
}

export const Visualizer: React.FC<VisualizerProps> = ({ inputVolume, outputVolume, isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let rotation = 0;

    const render = () => {
      // Resize
      canvas.width = canvas.clientWidth * window.devicePixelRatio;
      canvas.height = canvas.clientHeight * window.devicePixelRatio;
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);

      if (!isActive) {
        // Idle state: Slow pulsing circle
        ctx.beginPath();
        ctx.strokeStyle = '#334155'; // slate-700
        ctx.lineWidth = 2;
        ctx.arc(cx, cy, 50 + Math.sin(Date.now() / 1000) * 5, 0, Math.PI * 2);
        ctx.stroke();
        return;
      }

      // Determine active radius based on who is talking
      // Prioritize output (bot speaking) visually, but blend input if user interrupts
      const maxRadius = Math.min(w, h) * 0.4;
      const baseRadius = maxRadius * 0.3;
      
      // Smooth smoothing
      const intensity = Math.max(inputVolume, outputVolume); 
      const activeColor = outputVolume > inputVolume ? '#06b6d4' : '#a855f7'; // Cyan (Bot) vs Purple (User)

      rotation += 0.01 + (intensity * 0.1);

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotation);

      // Draw concentric waves
      const rings = 5;
      for (let i = 0; i < rings; i++) {
        ctx.beginPath();
        const r = baseRadius + (i * 20) + (intensity * 100 * ((rings - i) / rings));
        ctx.strokeStyle = activeColor;
        ctx.lineWidth = 2 + (intensity * 5);
        ctx.globalAlpha = 1 - (i / rings) - 0.2;
        
        // Deformed circle
        for (let a = 0; a < Math.PI * 2; a += 0.1) {
          const offset = Math.sin(a * 5 + rotation * (i % 2 === 0 ? 1 : -1)) * (intensity * 20);
          const x = (r + offset) * Math.cos(a);
          const y = (r + offset) * Math.sin(a);
          if (a === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.stroke();
      }

      ctx.restore();

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, [inputVolume, outputVolume, isActive]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-full rounded-full"
    />
  );
};
