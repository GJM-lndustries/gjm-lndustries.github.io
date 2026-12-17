import { Link } from "wouter";
import { ChevronRight } from "lucide-react";
import { useProgress } from "@/contexts/ProgressContext";
import { modules } from "@/lib/appData";
import { AREA_INFO } from "@/data/questions/meta";
import AreaIcon from "@/components/AreaIcon";

/** Nivel por área según el avance en sus lecciones (0 a 5). Es avance real, no un puntaje. */
export function areaLevel(pct: number): number {
  if (pct >= 100) return 5;
  if (pct >= 75) return 4;
  if (pct >= 50) return 3;
  if (pct >= 25) return 2;
  if (pct > 0) return 1;
  return 0;
}

/** Progreso visible por área: barra de lecciones, nivel y aciertos cuando ya hay respuestas. */
export default function AreaProgressCard() {
  const { progress, getModuleProgress } = useProgress();
  return (
    <section className="card p-5" aria-labelledby="progreso-areas" data-testid="progreso-areas">
      <h2 id="progreso-areas" className="section-title">Tu progreso por área</h2>
      <p className="mt-1 text-xs text-muted-foreground">Nivel según las lecciones que terminaste en cada área, de 0 a 5.</p>
      <ul className="mt-4 space-y-4">
        {modules.map(m => {
          const pct = getModuleProgress(m.id, m.lessons.map(l => l.id));
          const level = areaLevel(pct);
          const st = progress.areaStats[m.area];
          const label = AREA_INFO[m.area].label;
          return (
            <li key={m.id}>
              <Link href={`/${m.id}`} className="group block rounded-lg focus-visible:outline-2 focus-visible:outline-navy">
                <div className="flex items-center gap-3">
                  <AreaIcon area={m.area} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-foreground">{label}</span>
                      <span className="flex-shrink-0 text-xs tabular-nums text-muted-foreground">
                        {pct > 0 ? `Nivel ${level} · ${pct}%` : "Sin empezar"}
                      </span>
                    </div>
                    <div
                      className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted"
                      role="progressbar"
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={pct}
                      aria-label={`${label}: ${pct}% de las lecciones, nivel ${level}`}
                    >
                      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                    {st && st.answered > 0 && (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {st.correct} de {st.answered} respuestas correctas
                      </p>
                    )}
                  </div>
                  <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
