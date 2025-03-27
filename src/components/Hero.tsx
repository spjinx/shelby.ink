import React, { useEffect, useRef } from 'react';
import { ChevronDown } from 'lucide-react';

type TrailPoint = { x: number; y: number };

type Bubble = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  trail: TrailPoint[];
};

const InkBubbles = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Mouse position defaulting to center.
  const mousePos = useRef({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const bubbles = useRef<Bubble[]>([]);
  const initialBubbleCount = 30;
  const maxTrailLength = 15;
  const maxRadius = 30; // Cap merged blob size

  // Acceleration refs for click/drag speed effect.
  const accelerationRef = useRef(1);
  const targetAccelerationRef = useRef(1);

  // Ref for the texture pattern.
  const patternRef = useRef<CanvasPattern | null>(null);

  // Load the texture image used as a dissolve mask.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const textureImg = new Image();
    // Update the path to your texture image as needed.
    textureImg.src = '/dissolveTexture.png';
    textureImg.onload = () => {
      patternRef.current = ctx.createPattern(textureImg, 'repeat');
    };
  }, []);

  // Draw a blob with a noisy outline and a texture fill.
  const drawBlob = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    alpha: number,
    noiseFactor: number = 0.3
  ) => {
    const numPoints = 20;
    ctx.beginPath();
    for (let i = 0; i < numPoints; i++) {
      const angle = (i / numPoints) * 2 * Math.PI;
      // Offset to simulate the irregular edge of a painted stroke.
      const offset = (Math.random() - 0.5) * r * noiseFactor;
      const radius = r + offset;
      const px = x + radius * Math.cos(angle);
      const py = y + radius * Math.sin(angle);
      if (i === 0) {
        ctx.moveTo(px, py);
      } else {
        ctx.lineTo(px, py);
      }
    }
    ctx.closePath();
    // Use the texture pattern if available.
    if (patternRef.current) {
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = patternRef.current;
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = `rgba(0, 0, 0, ${alpha})`;
      ctx.fill();
    }
  };

  // Initialize bubble objects with empty trails.
  const initBubbles = (width: number, height: number) => {
    bubbles.current = [];
    for (let i = 0; i < initialBubbleCount; i++) {
      bubbles.current.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: Math.random() * 10 + 5,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        trail: [],
      });
    }
  };

  const handleMouseMove = (e: MouseEvent) => {
    mousePos.current.x = e.clientX;
    mousePos.current.y = e.clientY;
  };

  const handleMouseDown = () => {
    targetAccelerationRef.current = 2; // Speed up when mouse is down.
  };

  const handleMouseUp = () => {
    targetAccelerationRef.current = 1; // Decelerate when released.
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;
    initBubbles(width, height);

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mouseup', handleMouseUp);
    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initBubbles(width, height);
    });

    let animationFrameId: number;

    const update = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth easing for the acceleration factor.
      accelerationRef.current += (targetAccelerationRef.current - accelerationRef.current) * 0.05;

      // Update bubble positions and record trail positions.
      for (let i = 0; i < bubbles.current.length; i++) {
        const b = bubbles.current[i];
        const dx = mousePos.current.x - b.x;
        const dy = mousePos.current.y - b.y;
        const dist = Math.sqrt(dx * dx^2 + dy * dy);
        if (dist > 0) {
          b.vx += (dx / dist) * 0.001;
          b.vy += (dy / dist) * 0.001;
        }
        b.x += b.vx * accelerationRef.current;
        b.y += b.vy * accelerationRef.current;

        // Bounce off edges.
        if (b.x - b.r < 0 || b.x + b.r > width) {
          b.vx = -b.vx;
        }
        if (b.y - b.r < 0 || b.y + b.r > height) {
          b.vy = -b.vy;
        }

        // Record trail.
        b.trail.push({ x: b.x, y: b.y });
        if (b.trail.length > maxTrailLength) {
          b.trail.shift();
        }
      }

      // Merge overlapping bubbles, clamping the size.
      for (let i = 0; i < bubbles.current.length; i++) {
        for (let j = i + 1; j < bubbles.current.length; j++) {
          const b1 = bubbles.current[i];
          const b2 = bubbles.current[j];
          const dx = b1.x - b2.x;
          const dy = b1.y - b2.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          if (distance < b1.r + b2.r) {
            const newArea = Math.PI * b1.r * b1.r + Math.PI * b2.r * b2.r;
            let newR = Math.sqrt(newArea / Math.PI);
            if (newR > maxRadius) newR = maxRadius; // Cap the radius.
            const newX = (b1.x + b2.x) / 2;
            const newY = (b1.y + b2.y) / 2;
            const newVx = (b1.vx + b2.vx) / 2;
            const newVy = (b1.vy + b2.vy) / 2;
            bubbles.current[i] = {
              x: newX,
              y: newY,
              r: newR,
              vx: newVx,
              vy: newVy,
              trail: [...b1.trail, ...b2.trail].slice(-maxTrailLength),
            };
            bubbles.current.splice(j, 1);
            j--;
          }
        }
      }

      // Add new small bubbles if count drops.
      if (bubbles.current.length < initialBubbleCount) {
        bubbles.current.push({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 5 + 3,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          trail: [],
        });
      }

      // Draw each bubble's trail and its current state.
      for (let i = 0; i < bubbles.current.length; i++) {
        const b = bubbles.current[i];
        if (b.trail.length > 1) {
          for (let j = 0; j < b.trail.length - 1; j++) {
            const t = b.trail[j];
            const factor = j / (b.trail.length - 1);
            const trailAlpha = 0.05 + factor * 0.15;
            const trailRadius = b.r * (0.8 + factor * 0.2);
            drawBlob(ctx, t.x, t.y, trailRadius, trailAlpha);
          }
        }
        // Draw the current blob.
        drawBlob(ctx, b.x, b.y, b.r, 0.3);
      }

      animationFrameId = requestAnimationFrame(update);
    };

    update();

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mouseup', handleMouseUp);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="absolute top-0 left-0 w-full h-full" />;
};

export default function Hero() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-50 relative overflow-hidden">
      {/* Background canvas animation */}
      <InkBubbles />
      {/* Main content placed above the canvas */}
      <div className="text-center px-4 relative z-10">
        <h1 className="text-4xl md:text-6xl font-bold mb-6">
          <span className="bg-gradient-to-r from-purple-600 to-blue-500 bg-clip-text text-transparent">
            Creative Developer
          </span>
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
          Blending technical expertise with creative vision to craft immersive digital experiences
          through 3D environments, software engineering, and interactive design.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <a
            href="#environments"
            className="px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            View My Work
          </a>
          <a
            href="#contact"
            className="px-6 py-3 border-2 border-purple-600 text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
          >
            Get in Touch
          </a>
        </div>
      </div>
      <div className="absolute bottom-8 left-1/2 transform -translate-x-1/2 animate-bounce relative z-10">
        <ChevronDown className="w-8 h-8 text-gray-400" />
      </div>
    </div>
  );
}
