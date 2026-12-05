import { useEffect, useRef } from "react";

interface InteractiveBackgroundProps {
  variant?: "landing" | "app";
  tone?: "shield" | "danger";
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export function InteractiveBackground({
  variant = "landing",
  tone = "shield",
}: InteractiveBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const variantRef = useRef(variant);
  const toneRef = useRef(tone);

  useEffect(() => {
    variantRef.current = variant;
  }, [variant]);

  useEffect(() => {
    toneRef.current = tone;
  }, [tone]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let rafId = 0;

    // Smoothed pointer position (starts softly near upper-center hero)
    const pointer = {
      x: width * 0.55,
      y: height * 0.32,
      targetX: width * 0.55,
      targetY: height * 0.32,
      active: false,
    };

    const ripples: Ripple[] = [];

    function resize() {
      if (!canvas || !ctx) return;
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    resize();

    function handlePointerMove(e: PointerEvent) {
      pointer.targetX = e.clientX;
      pointer.targetY = e.clientY;
      pointer.active = true;
    }

    function handlePointerLeave() {
      pointer.active = false;
    }

    function handlePointerDown(e: PointerEvent) {
      if (prefersReducedMotion) return;
      if (ripples.length >= 4) ripples.shift();
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 8,
        maxRadius: variantRef.current === "landing" ? 320 : 210,
        alpha: variantRef.current === "landing" ? 0.28 : 0.14,
      });
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    const spacing = 46;
    let startTime = performance.now();

    function drawFrame(now: number) {
      if (!ctx) return;
      const elapsed = (now - startTime) * 0.001;
      const isLanding = variantRef.current === "landing";
      const isDanger = toneRef.current === "danger";

      const r = isDanger ? 239 : 34;
      const g = isDanger ? 68 : 197;
      const b = isDanger ? 68 : 94;

      // Subtle intensity damping inside the app tools so alerts stay 100% legible
      const intensity = isLanding ? 1 : 0.52;

      // Ease pointer smoothly (or gentle idle drift when not hovering)
      if (!pointer.active && !prefersReducedMotion) {
        pointer.targetX =
          width * 0.52 + Math.sin(elapsed * 0.28) * Math.min(width * 0.16, 220);
        pointer.targetY =
          height * 0.34 + Math.cos(elapsed * 0.22) * Math.min(height * 0.12, 110);
      }

      pointer.x += (pointer.targetX - pointer.x) * 0.075;
      pointer.y += (pointer.targetY - pointer.y) * 0.075;

      // Clear with deep obsidian
      ctx.fillStyle = "#050606";
      ctx.fillRect(0, 0, width, height);

      // Top ambient horizon glow
      const topGlow = ctx.createRadialGradient(
        width * 0.5,
        -height * 0.12,
        0,
        width * 0.5,
        height * 0.05,
        Math.max(width * 0.62, 520)
      );
      topGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.095 * intensity})`);
      topGlow.addColorStop(0.55, `rgba(${r}, ${g}, ${b}, ${0.02 * intensity})`);
      topGlow.addColorStop(1, "rgba(5, 6, 6, 0)");
      ctx.fillStyle = topGlow;
      ctx.fillRect(0, 0, width, height);

      // Interactive cursor spotlight halo
      const haloRadius = isLanding ? 360 : 280;
      const cursorGlow = ctx.createRadialGradient(
        pointer.x,
        pointer.y,
        0,
        pointer.x,
        pointer.y,
        haloRadius
      );
      cursorGlow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${0.11 * intensity})`);
      cursorGlow.addColorStop(0.45, `rgba(${r}, ${g}, ${b}, ${0.03 * intensity})`);
      cursorGlow.addColorStop(1, "rgba(5, 6, 6, 0)");
      ctx.fillStyle = cursorGlow;
      ctx.fillRect(0, 0, width, height);

      // Precision dot matrix with subtle reactive displacement & filaments
      const cols = Math.ceil(width / spacing) + 1;
      const rows = Math.ceil(height / spacing) + 1;
      const offsetX = (width - (cols - 1) * spacing) * 0.5;
      const offsetY = (height - (rows - 1) * spacing) * 0.5;
      const influenceRadius = isLanding ? 210 : 160;
      const influenceSq = influenceRadius * influenceRadius;

      const litNodes: Array<{ x: number; y: number; weight: number }> = [];

      for (let row = 0; row < rows; row++) {
        const baseY = offsetY + row * spacing;
        for (let col = 0; col < cols; col++) {
          const baseX = offsetX + col * spacing;
          const dx = baseX - pointer.x;
          const dy = baseY - pointer.y;
          const distSq = dx * dx + dy * dy;

          let boost = 0;
          let drawX = baseX;
          let drawY = baseY;

          if (distSq < influenceSq) {
            const dist = Math.sqrt(distSq);
            const t = 1 - dist / influenceRadius;
            boost = t * t;
            // Subtle magnetic pull toward cursor ring
            if (!prefersReducedMotion && dist > 1) {
              const pull = boost * 5.5;
              drawX += (dx / dist) * pull;
              drawY += (dy / dist) * pull;
            }
          }

          // Ripple wave modulation
          let rippleBoost = 0;
          for (let k = 0; k < ripples.length; k++) {
            const rp = ripples[k];
            const rdx = baseX - rp.x;
            const rdy = baseY - rp.y;
            const rDist = Math.sqrt(rdx * rdx + rdy * rdy);
            const band = Math.abs(rDist - rp.radius);
            if (band < 36) {
              rippleBoost = Math.max(
                rippleBoost,
                (1 - band / 36) * rp.alpha * 2.2
              );
            }
          }

          const totalBoost = Math.min(1, boost + rippleBoost);
          const dotAlpha =
            (0.11 + totalBoost * 0.56) * intensity;
          const dotRadius = 1.0 + totalBoost * 1.45;

          ctx.fillStyle =
            totalBoost > 0.08
              ? `rgba(${r}, ${g}, ${b}, ${dotAlpha})`
              : `rgba(180, 192, 185, ${0.1 * intensity})`;

          ctx.beginPath();
          ctx.arc(drawX, drawY, dotRadius, 0, Math.PI * 2);
          ctx.fill();

          if (boost > 0.36 && litNodes.length < 36) {
            litNodes.push({ x: drawX, y: drawY, weight: boost });
          }
        }
      }

      // Ultra-fine hairline filaments strictly between adjacent lit nodes near cursor
      ctx.lineWidth = 0.8;
      for (let i = 0; i < litNodes.length; i++) {
        const a = litNodes[i];
        for (let j = i + 1; j < litNodes.length; j++) {
          const bNode = litNodes[j];
          const lx = a.x - bNode.x;
          const ly = a.y - bNode.y;
          const lDist = Math.sqrt(lx * lx + ly * ly);
          if (lDist < spacing * 1.55) {
            const lineAlpha =
              Math.min(a.weight, bNode.weight) * 0.24 * intensity;
            ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${lineAlpha})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(bNode.x, bNode.y);
            ctx.stroke();
          }
        }
      }

      // Draw & advance subtle sonar click ripples
      for (let k = ripples.length - 1; k >= 0; k--) {
        const rp = ripples[k];
        ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${rp.alpha * 0.55})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();

        rp.radius += (rp.maxRadius - rp.radius) * 0.055 + 1.8;
        rp.alpha *= 0.945;
        if (rp.alpha < 0.008 || rp.radius >= rp.maxRadius) {
          ripples.splice(k, 1);
        }
      }

      if (!prefersReducedMotion) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    }

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
