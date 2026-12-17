import { useEffect, useState } from "react";
import { Link } from "wouter";
import { CalendarDays, Check, ChevronRight, Flame, ShieldCheck } from "lucide-react";
import { useProgress } from "@/contexts/ProgressContext";
import { bogotaDateString } from "@/lib/streaks";
import { dailyQuestions, loadRetoDiario } from "@/lib/retoDiario";
import { allQuestions } from "@/data/questions";

/** Entrada al reto diario de 5 preguntas, con la racha y el protector de racha a la vista. */
export default function RetoDiarioCard() {
  const { progress } = useProgress();
  const [info, setInfo] = useState<{ done: boolean; correct: number; started: number } | null>(null);
  useEffect(() => {
    const d = bogotaDateString();
    const s = loadRetoDiario(d);
    const qs = dailyQuestions(allQuestions, d);
    const answered = qs.filter(q => s.answers[q.id] != null).length;
    setInfo({ done: s.finished, correct: qs.filter(q => s.answers[q.id] === q.answer).length, started: answered });
  }, []);
  const st = progress.streakState;
  const protector = st.freezesAvailable > 0;

  return (
    <section className="card p-5" aria-labelledby="reto-diario-titulo" data-testid="reto-diario-card">
      <div className="flex items-start gap-3">
        <span className="icon-tile bg-navy/5 text-navy" aria-hidden="true">
          <CalendarDays className="h-5 w-5" strokeWidth={1.75} />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id="reto-diario-titulo" className="font-['Lexend'] text-[17px] font-semibold text-foreground">Reto diario: 5 preguntas</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Una por área, las mismas para todos hoy. Al final ves tu resultado y la explicación.
          </p>
        </div>
      </div>

      <ul className="mt-4 flex flex-wrap gap-2 text-xs">
        <li className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 font-semibold text-orange-700" data-testid="racha-chip">
          <Flame className="h-3.5 w-3.5" aria-hidden="true" />
          {st.current > 0 ? `Racha: ${st.current} ${st.current === 1 ? "día" : "días"}` : "Tu racha empieza hoy"}
        </li>
        <li className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1.5 font-semibold text-sky-800" data-testid="protector-chip">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {protector ? "Protector de racha disponible" : "Protector de racha: vuelve la próxima semana"}
        </li>
      </ul>

      <div className="mt-4">
        {info?.done ? (
          <Link href="/reto-diario" className="btn-secondary w-full" data-testid="reto-diario-enlace">
            <Check className="h-4 w-4" aria-hidden="true" /> Reto de hoy terminado: {info.correct} de 5. Ver resultado
          </Link>
        ) : (
          <Link href="/reto-diario" className="btn-secondary w-full" data-testid="reto-diario-enlace">
            {info && info.started > 0 ? `Continuar el reto diario (${info.started} de 5)` : "Hacer el reto diario"}
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </Link>
        )}
      </div>
    </section>
  );
}
