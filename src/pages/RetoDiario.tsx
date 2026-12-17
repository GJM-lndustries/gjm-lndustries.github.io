import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import { CalendarCheck, CheckCircle2, ChevronRight, Flame, ShieldCheck, Target } from "lucide-react";
import { useProgress } from "@/contexts/ProgressContext";
import QuestionView from "@/components/QuestionView";
import { withMotion } from "@/components/withMotion";
import { allQuestions, AREA_INFO } from "@/data/questions";
import { bogotaDateString } from "@/lib/streaks";
import {
  dailyQuestions,
  finishRetoDiario,
  loadRetoDiario,
  retosTerminados,
  saveRetoDiario,
  type RetoDiarioState,
} from "@/lib/retoDiario";

const FECHA = new Intl.DateTimeFormat("es-CO", { weekday: "long", day: "numeric", month: "long", timeZone: "America/Bogota" });

/**
 * Reto diario: 5 preguntas del banco, una por área, iguales para todos durante el día.
 * Se responde una por una y al final se ve el resultado con la explicación de cada pregunta.
 */
function RetoDiario() {
  const { progress, recordAnswer, trackChallengeQuestion, completeDailyReto } = useProgress();
  // La fecha se fija después de montar: el HTML prerenderizado no sabe qué día se abrirá.
  const [today, setToday] = useState<string | null>(null);
  /** Pregunta que se está viendo (se avanza solo al pulsar «Siguiente»). */
  const [cursor, setCursor] = useState(0);
  const [state, setState] = useState<RetoDiarioState | null>(null);

  useEffect(() => {
    const d = bogotaDateString();
    setToday(d);
    const st = loadRetoDiario(d);
    setState(st);
    // Si quedó a medias, se retoma en la primera pregunta sin responder.
    const qs = dailyQuestions(allQuestions, d);
    const first = qs.findIndex(q => st.answers[q.id] == null);
    setCursor(first === -1 ? qs.length - 1 : first);
  }, []);

  const questions = useMemo(() => (today ? dailyQuestions(allQuestions, today) : []), [today]);

  const update = (next: RetoDiarioState) => {
    setState(next);
    saveRetoDiario(next);
  };

  if (!today || !state) {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <h1 className="page-title">Reto diario</h1>
        <p className="text-sm text-muted-foreground">Cargando las 5 preguntas de hoy…</p>
      </div>
    );
  }

  const answeredCount = questions.filter(q => state.answers[q.id] != null).length;
  const correct = questions.filter(q => state.answers[q.id] === q.answer).length;
  const streak = progress.streakState;

  const select = (optionId: string) => {
    const q = questions[cursor];
    if (!q || state.answers[q.id] != null) return;
    if (q.options.find(o => o.id === optionId)?.ejemplo) return;
    recordAnswer(q, optionId === q.answer, optionId);
    trackChallengeQuestion();
    update({ ...state, answers: { ...state.answers, [q.id]: optionId } });
  };

  const next = () => {
    const done = questions.every(q => state.answers[q.id] != null);
    if (!done) setCursor(c => Math.min(c + 1, questions.length - 1));
    if (done && !state.finished) {
      update(finishRetoDiario(state, questions));
      completeDailyReto();
    }
    window.scrollTo({ top: 0 });
  };

  const fecha = FECHA.format(new Date(`${today}T12:00:00-05:00`));

  // ---------- Resultado ----------
  if (state.finished) {
    const terminados = retosTerminados(state);
    return (
      <div className="mx-auto max-w-2xl space-y-5">
        <header>
          <p className="eyebrow first-letter:uppercase">{fecha}</p>
          <h1 className="page-title mt-1">Reto diario</h1>
        </header>

        <section className="card p-5 text-center" aria-labelledby="resultado-titulo" data-testid="reto-diario-resultado">
          <span className="icon-tile mx-auto h-14 w-14 rounded-2xl bg-brand-soft text-green-700" aria-hidden="true">
            <Target className="h-7 w-7" strokeWidth={1.75} />
          </span>
          <h2 id="resultado-titulo" className="mt-4 font-['Lexend'] text-xl font-bold text-foreground">
            Acertaste <span className="tabular-nums">{correct}</span> de {questions.length}
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            {correct === questions.length
              ? "Las cinco correctas. Buen trabajo de hoy."
              : "Cada explicación de abajo te muestra cómo se resuelve. Mañana hay 5 preguntas nuevas."}
          </p>
          <ul className="mt-4 flex flex-wrap justify-center gap-2 text-xs">
            <li className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1.5 font-semibold text-orange-700">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" /> Racha: {streak.current} {streak.current === 1 ? "día" : "días"}
            </li>
            <li className="inline-flex items-center gap-1.5 rounded-full bg-navy/5 px-3 py-1.5 font-semibold text-navy">
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" /> Retos diarios terminados: {terminados}
            </li>
          </ul>
          {terminados >= 1 && (
            <p className="mt-3 text-xs text-muted-foreground">
              {terminados >= 7 ? "Logro: 7 retos diarios terminados." : terminados >= 3 ? "Logro: 3 retos diarios terminados." : "Logro: tu primer reto diario."}
            </p>
          )}
        </section>

        <section className="space-y-4" aria-labelledby="repaso-titulo">
          <h2 id="repaso-titulo" className="section-title">Revisa cada pregunta</h2>
          {questions.map((q, i) => (
            <article key={q.id} className="card space-y-3 p-4" data-testid="reto-diario-repaso">
              <p className="text-xs font-semibold text-muted-foreground">
                Pregunta {i + 1} · {AREA_INFO[q.area].label} ·{" "}
                {state.answers[q.id] === q.answer ? <span className="text-green-700">Correcta</span> : <span className="text-foreground">Para repasar</span>}
              </p>
              <QuestionView question={q} selected={state.answers[q.id] ?? null} answered onSelect={() => {}} />
            </article>
          ))}
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <Link href="/inicio" className="btn-primary w-full">Volver a tu plan</Link>
          <Link href="/practica" className="btn-secondary w-full">Seguir practicando (opcional)</Link>
        </div>
      </div>
    );
  }

  // ---------- En curso ----------
  const showing = questions[Math.min(cursor, questions.length - 1)]!;
  const showingAnswered = state.answers[showing.id] != null;
  const isLast = answeredCount === questions.length;

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <header>
        <p className="eyebrow first-letter:uppercase">{fecha}</p>
        <h1 className="page-title mt-1">Reto diario</h1>
        <p className="mt-1 text-[15px] text-muted-foreground">
          5 preguntas, una por área. Hoy son las mismas para todos y mañana cambian. Toma unos 5 minutos.
        </p>
      </header>

      <div className="flex items-center justify-between text-sm font-semibold text-foreground">
        <span data-testid="reto-diario-progreso">Pregunta {Math.min(cursor + 1, questions.length)} de {questions.length}</span>
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Cuenta para tu racha
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={answeredCount} aria-label="Avance del reto diario">
        <div className="h-full rounded-full bg-brand transition-[width]" style={{ width: `${(answeredCount / questions.length) * 100}%` }} />
      </div>

      <QuestionView question={showing} selected={state.answers[showing.id] ?? null} answered={showingAnswered} onSelect={select} showMeta />

      {showingAnswered && (
        <button type="button" onClick={next} className="btn-primary w-full" data-testid="reto-diario-siguiente">
          {isLast ? <>Ver mi resultado <CheckCircle2 className="h-5 w-5" aria-hidden="true" /></> : <>Siguiente pregunta <ChevronRight className="h-5 w-5" aria-hidden="true" /></>}
        </button>
      )}
    </div>
  );
}

export default withMotion(RetoDiario);
