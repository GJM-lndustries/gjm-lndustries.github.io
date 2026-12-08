import type { Figure } from "@/data/questions/types";

/**
 * Figura SVG de una pregunta. Se muestra como imagen (no ejecuta nada del SVG) que ocupa el
 * ancho disponible y mantiene su proporción; el texto alternativo viene del banco y es obligatorio.
 */
export default function FigureView({ figure, className = "", compact = false }: { figure: Figure; className?: string; compact?: boolean }) {
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(figure.svg)}`;
  return (
    <img
      src={src}
      alt={figure.alt}
      loading="lazy"
      decoding="async"
      draggable={false}
      data-figure="true"
      className={`block h-auto w-full select-none rounded-lg border border-border bg-white ${compact ? "max-w-[260px]" : "max-w-[560px]"} ${className}`}
    />
  );
}
