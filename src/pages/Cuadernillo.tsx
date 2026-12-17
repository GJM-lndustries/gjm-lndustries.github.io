import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, ChevronLeft, ChevronRight, ClipboardList, Clock, FileText, ListChecks } from "lucide-react";
import { useProgress } from "@/contexts/ProgressContext";
import RichText from "@/components/RichText";
import FigureView from "@/components/FigureView";
import { allQuestions, AREA_INFO, getStimulus, type Question } from "@/data/questions";
import { AREA_IDS, type AreaId } from "@/data/questions/types";
import {
  buildCuadernillo,
  CUADERNILLO_SIZES,
  formatClock,
  gradeCuadernillo,
  markableOptions,
  type CuadernilloArea,
  type CuadernilloSize,
} from "@/lib/cuadernillo";

type Phase = "setup" | "running" | "result";

const PAPER = "#FAF8F3";
const INK = "#1f2933";
/** Grafito de lápiz n.º 2. */
const GRAPHITE = "#3f3f46";
const SERIF = "Georgia, 'Times New Roman', Times, serif";

const letter = (id: string) => id.toUpperCase();

/** Hoja de respuestas con óvalos. Tocar una fila lleva a esa pregunta. */
function HojaRespuestas({
  questions,
  answers,
  current,
  onMark,
  onJump,
  readOnly = false,
}: {
  questions: Question[];
  answers: Record<string, string>;
  current?: number;
  onMark?: (qid: string, optionId: string) => void;
  onJump?: (index: number) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="rounded-md border border-[#d6d0c2] bg-white p-3" data-testid="hoja-respuestas" style={{ fontFamily: SERIF }}>
      <p className="border-b border-[#d6d0c2] pb-2 text-center text-sm font-bold uppercase tracking-wide" style={{ color: INK }}>
        Hoja de respuestas
      </p>
      <ol className="mt-2 divide-y divide-[#eee9dd]">
        {questions.map((q, i) => {
          const marked = answers[q.id];
          return (
            <li key={q.id} className={`flex items-center gap-2 py-1.5 ${current === i ? "bg-[#f1ede2]" : ""}`} data-testid="hoja-fila">
              <button
                type="button"
                onClick={() => onJump?.(i)}
                className="w-7 flex-shrink-0 text-right text-sm font-bold tabular-nums"
                style={{ color: INK }}
                aria-label={`Ir a la pregunta ${i + 1}`}
                aria-current={current === i ? "true" : undefined}
              >
                {i + 1}.
              </button>
              <div className="flex flex-wrap gap-1.5" role={readOnly ? undefined : "group"} aria-label={`Respuesta de la pregunta ${i + 1}`}>
                {markableOptions(q).map(o => {
                  const on = marked === o.id;
                  const correct = readOnly && o.id === q.answer;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      disabled={readOnly}
                      aria-pressed={readOnly ? undefined : on}
                      aria-label={`Pregunta ${i + 1}, opción ${letter(o.id)}${on ? ", marcada" : ""}`}
                      onClick={() => onMark?.(q.id, o.id)}
                      className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold transition-colors disabled:cursor-default ${
                        correct ? "border-green-700 ring-2 ring-green-600" : "border-[#6b665b]"
                      }`}
                      style={{ backgroundColor: on ? GRAPHITE : "#fff", color: on ? "#fff" : "#4b463c" }}
                    >
                      {letter(o.id)}
                    </button>
                  );
                })}
              </div>
              {readOnly && (
                <span className="ml-auto text-xs" style={{ color: marked === q.answer ? "#166534" : "#7f1d1d" }}>
                  {marked == null ? "En blanco" : marked === q.answer ? "Correcta" : `Correcta: ${letter(q.answer)}`}
                </span>
              )}
            </li>
          );
        })}
      </ol>
      {readOnly && <p className="mt-2 text-xs text-[#6b665b]">El círculo verde señala la respuesta correcta.</p>}
    </div>
  );
}

/** Una pregunta del cuadernillo, con aspecto de examen impreso. */
function PreguntaImpresa({ q, n }: { q: Question; n: number }) {
  const stimulus = getStimulus(q.stimulusId);
  return (
    <article className="space-y-3" style={{ fontFamily: SERIF, color: INK }} data-testid="cuadernillo-pregunta">
      {stimulus && (
        <section aria-label="Texto de la pregunta" className="border-l-2 border-[#c9c2b0] pl-3">
          <p className="mb-1 text-xs font-bold uppercase tracking-wide text-[#6b665b]">{stimulus.title ?? "Lee el siguiente texto:"}</p>
          <RichText text={stimulus.text} className="text-[15px] leading-relaxed" />
          {stimulus.figure && <FigureView figure={stimulus.figure} className="mt-2" />}
        </section>
      )}
      <div className="flex gap-2 text-[15px] leading-relaxed">
        <span className="font-bold tabular-nums">{n}.</span>
        <div className="min-w-0 flex-1">
          <RichText text={q.enunciado} className="leading-relaxed" />
          {q.figure && <FigureView figure={q.figure} className="mt-2" />}
        </div>
      </div>
      <ul className="space-y-1.5 pl-6 text-[15px]">
        {q.options.map(o => (
          <li key={o.id} className={`flex gap-2 ${o.ejemplo ? "text-[#8a8477] line-through" : ""}`}>
            <span className="font-bold">{letter(o.id)}.</span>
            <span className="min-w-0">
              <RichText text={o.text} inline />
              {o.figure && <FigureView figure={o.figure} className="mt-1" />}
              {o.ejemplo && <span className="ml-1 text-xs no-underline"> (usada en el ejemplo)</span>}
            </span>
          </li>
        ))}
      </ul>
    </article>
  );
}

export default function Cuadernillo() {
  const { recordAnswer } = useProgress();
  const [phase, setPhase] = useState<Phase>("setup");
  const [size, setSize] = useState<CuadernilloSize>("corta");
  const [area, setArea] = useState<CuadernilloArea>("todas");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [timeUp, setTimeUp] = useState(false);
  const [mobileSheet, setMobileSheet] = useState(false);
  const startedAt = useRef(0);

  const total = CUADERNILLO_SIZES[size].minutos * 60;
  const marked = questions.filter(q => answers[q.id] != null).length;
  const blank = questions.length - marked;

  const start = () => {
    const qs = buildCuadernillo(allQuestions, size, area);
    setQuestions(qs);
    setAnswers({});
    setIndex(0);
    setLeft(CUADERNILLO_SIZES[size].minutos * 60);
    setElapsed(0);
    setTimeUp(false);
    setMobileSheet(false);
    startedAt.current = Date.now();
    setPhase("running");
    window.scrollTo({ top: 0 });
  };

  const deliver = (byTime = false) => {
    const used = Math.min(total, Math.round((Date.now() - startedAt.current) / 1000));
    setElapsed(byTime ? total : used);
    setTimeUp(byTime);
    for (const q of questions) {
      const a = answers[q.id];
      if (a != null) recordAnswer(q, a === q.answer, a);
    }
    setConfirmOpen(false);
    setPhase("result");
    window.scrollTo({ top: 0 });
  };

  // Cuenta regresiva sobria: al llegar a cero se entrega la hoja.
  useEffect(() => {
    if (phase !== "running") return;
    const id = window.setInterval(() => {
      const remaining = total - Math.floor((Date.now() - startedAt.current) / 1000);
      setLeft(Math.max(0, remaining));
      if (remaining <= 0) {
        window.clearInterval(id);
        deliver(true);
      }
    }, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, total, questions, answers]);

  const result = useMemo(() => gradeCuadernillo(questions, answers), [questions, answers]);

  const mark = (qid: string, optionId: string) =>
    setAnswers(prev => {
      const next = { ...prev };
      if (next[qid] === optionId) delete next[qid]; // tocar la misma burbuja la borra, como borrar con goma
      else next[qid] = optionId;
      return next;
    });

  const jump = (i: number) => {
    setIndex(i);
    setMobileSheet(false);
    window.scrollTo({ top: 0 });
  };

  const header = (
    <header className="border-b-2 border-[#1e2a44] pb-3 text-center" style={{ fontFamily: SERIF }}>
      <p className="text-xs uppercase tracking-[0.2em] text-[#6b665b]">Simulación de ProICFES · proyecto independiente, no afiliado al ICFES oficial</p>
      <h1 className="mt-1 text-2xl font-bold md:text-3xl" style={{ color: "#1e2a44" }}>Simulacro en papel · Cuadernillo ProICFES</h1>
    </header>
  );

  // ---------- Configuración ----------
  if (phase === "setup") {
    return (
      <div className="-mx-4 -my-6 min-h-[80vh] px-4 py-6 sm:-mx-6 sm:px-6" style={{ backgroundColor: PAPER }}>
        <div className="mx-auto max-w-3xl space-y-6">
          {header}
          <p className="text-center text-[15px] leading-relaxed" style={{ fontFamily: SERIF, color: INK }}>
            Practica como en el aula: lees las preguntas en el cuadernillo y marcas tus respuestas rellenando óvalos en la hoja de respuestas, como el día del examen en papel.
          </p>

          <section className="rounded-md border border-[#d6d0c2] bg-white p-5" aria-labelledby="tamano-t">
            <h2 id="tamano-t" className="font-['Lexend'] text-base font-semibold text-foreground">Elige la sesión</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {(Object.keys(CUADERNILLO_SIZES) as CuadernilloSize[]).map(k => {
                const s = CUADERNILLO_SIZES[k];
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSize(k)}
                    aria-pressed={size === k}
                    className={`rounded-md border p-4 text-left ${size === k ? "border-navy bg-navy/5 ring-1 ring-navy" : "border-[#d6d0c2] bg-white"}`}
                    data-testid={`tamano-${k}`}
                  >
                    <span className="block font-semibold text-foreground">{s.label}</span>
                    <span className="block text-sm text-muted-foreground">{s.preguntas} preguntas · {s.minutos} min</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-md border border-[#d6d0c2] bg-white p-5" aria-labelledby="area-t">
            <h2 id="area-t" className="font-['Lexend'] text-base font-semibold text-foreground">Áreas</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(["todas", ...AREA_IDS] as CuadernilloArea[]).map(a => (
                <button
                  key={a}
                  type="button"
                  onClick={() => setArea(a)}
                  aria-pressed={area === a}
                  className={`min-h-10 rounded-full border px-4 text-sm font-medium ${area === a ? "border-navy bg-navy text-white" : "border-[#d6d0c2] bg-white text-foreground"}`}
                >
                  {a === "todas" ? "Las 5 áreas mezcladas" : AREA_INFO[a as AreaId].label}
                </button>
              ))}
            </div>
          </section>

          <button type="button" onClick={start} className="btn-primary w-full" data-testid="cuadernillo-empezar">
            <FileText className="h-5 w-5" aria-hidden="true" /> Abrir el cuadernillo
          </button>
          <p className="text-center text-xs text-muted-foreground">Sin puntaje oficial: al entregar ves tus aciertos por área y la explicación de cada pregunta.</p>
        </div>
      </div>
    );
  }

  // ---------- Resultado ----------
  if (phase === "result") {
    return (
      <div className="-mx-4 -my-6 min-h-[80vh] px-4 py-6 sm:-mx-6 sm:px-6" style={{ backgroundColor: PAPER }}>
        <div className="mx-auto max-w-3xl space-y-6">
          {header}
          <section className="rounded-md border border-[#d6d0c2] bg-white p-5" aria-labelledby="res-t" data-testid="cuadernillo-resultado">
            <h2 id="res-t" className="font-['Lexend'] text-lg font-bold text-foreground">Resultado de tu hoja de respuestas</h2>
            {timeUp && <p className="mt-1 text-sm text-muted-foreground">Se terminó el tiempo y entregamos tu hoja tal como estaba.</p>}
            <p className="mt-3 font-['Lexend'] text-3xl font-bold tabular-nums text-navy">
              {result.correct} <span className="text-lg font-semibold text-muted-foreground">de {result.total} correctas</span>
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              Tiempo usado: {formatClock(elapsed)} · En blanco: {result.blank}
            </p>
            <table className="mt-4 w-full text-sm">
              <caption className="sr-only">Aciertos por área</caption>
              <thead>
                <tr className="border-b border-[#d6d0c2] text-left">
                  <th scope="col" className="py-2 font-semibold">Área</th>
                  <th scope="col" className="py-2 text-right font-semibold">Correctas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee9dd]">
                {result.perArea.map(r => (
                  <tr key={r.area}>
                    <th scope="row" className="py-2 text-left font-medium">{AREA_INFO[r.area].label}</th>
                    <td className="py-2 text-right tabular-nums">{r.correct} de {r.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-3 text-xs text-muted-foreground">Es un conteo de aciertos de esta práctica, no un puntaje del ICFES.</p>
          </section>

          <section aria-labelledby="rev-hoja">
            <h2 id="rev-hoja" className="mb-2 font-['Lexend'] text-base font-semibold text-foreground">Tu hoja comparada con las respuestas correctas</h2>
            <HojaRespuestas questions={questions} answers={answers} readOnly />
          </section>

          <section className="space-y-4" aria-labelledby="rev-preg">
            <h2 id="rev-preg" className="font-['Lexend'] text-base font-semibold text-foreground">Revisión pregunta por pregunta</h2>
            {questions.map((q, i) => {
              const a = answers[q.id];
              return (
                <article key={q.id} className="space-y-3 rounded-md border border-[#d6d0c2] bg-white p-4" data-testid="cuadernillo-revision">
                  <p className="text-xs font-semibold text-muted-foreground">
                    {AREA_INFO[q.area].label} · {a == null ? "La dejaste en blanco" : a === q.answer ? "Correcta" : `Marcaste ${letter(a)}`} · Respuesta correcta: {letter(q.answer)}
                  </p>
                  <PreguntaImpresa q={q} n={i + 1} />
                  <div className="rounded-md bg-[#f1ede2] p-3 text-sm leading-relaxed" style={{ color: INK }}>
                    <p className="mb-1 font-semibold">Explicación</p>
                    <RichText text={q.explanation} />
                  </div>
                </article>
              );
            })}
          </section>

          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setPhase("setup")} className="btn-primary w-full">Hacer otro cuadernillo</button>
            <Link href="/inicio" className="btn-secondary w-full">Volver a tu plan</Link>
          </div>
        </div>
      </div>
    );
  }

  // ---------- En curso ----------
  const q = questions[index]!;
  return (
    <div className="-mx-4 -my-6 min-h-[80vh] px-4 py-6 sm:-mx-6 sm:px-6" style={{ backgroundColor: PAPER }}>
      <div className="mx-auto max-w-6xl space-y-4">
        {header}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-[#d6d0c2] bg-white px-4 py-2 text-sm" style={{ color: INK }}>
          <span className="inline-flex items-center gap-1.5 tabular-nums" role="timer" aria-label={`Tiempo restante: ${formatClock(left)}`} data-testid="cuadernillo-reloj">
            <Clock className="h-4 w-4" aria-hidden="true" /> Tiempo restante: <strong>{formatClock(left)}</strong>
          </span>
          <span className="inline-flex items-center gap-1.5 tabular-nums" data-testid="cuadernillo-marcadas">
            <ListChecks className="h-4 w-4" aria-hidden="true" /> Marcadas: <strong>{marked}</strong> de {questions.length}
          </span>
          <button type="button" onClick={() => setMobileSheet(v => !v)} className="btn-secondary btn-sm lg:hidden" aria-expanded={mobileSheet} data-testid="abrir-hoja">
            <ClipboardList className="h-4 w-4" aria-hidden="true" /> {mobileSheet ? "Ver el cuadernillo" : "Ver hoja de respuestas"}
          </button>
        </div>

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start">
          {/* Cuadernillo */}
          <section className={`rounded-md border border-[#d6d0c2] bg-white p-5 ${mobileSheet ? "hidden lg:block" : ""}`} aria-label="Cuadernillo" data-testid="cuadernillo-panel">
            <p className="mb-3 text-xs uppercase tracking-wide text-[#6b665b]">Pregunta {index + 1} de {questions.length} · {AREA_INFO[q.area].label}</p>
            <PreguntaImpresa q={q} n={index + 1} />

            <div className="mt-5 rounded-md border border-dashed border-[#c9c2b0] p-3 lg:hidden">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-[#6b665b]">Marca tu respuesta</p>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`Respuesta de la pregunta ${index + 1}`}>
                {markableOptions(q).map(o => {
                  const on = answers[q.id] === o.id;
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      aria-label={`Opción ${letter(o.id)}${on ? ", marcada" : ""}`}
                      onClick={() => mark(q.id, o.id)}
                      className="flex h-10 w-10 items-center justify-center rounded-full border border-[#6b665b] text-sm font-bold"
                      style={{ backgroundColor: on ? GRAPHITE : "#fff", color: on ? "#fff" : "#4b463c" }}
                    >
                      {letter(o.id)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-3">
              <button type="button" onClick={() => jump(Math.max(0, index - 1))} disabled={index === 0} className="btn-secondary btn-sm disabled:opacity-40">
                <ChevronLeft className="h-4 w-4" aria-hidden="true" /> Anterior
              </button>
              <button type="button" onClick={() => jump(Math.min(questions.length - 1, index + 1))} disabled={index === questions.length - 1} className="btn-secondary btn-sm disabled:opacity-40">
                Siguiente <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </section>

          {/* Hoja de respuestas */}
          <aside className={`space-y-3 lg:sticky lg:top-20 ${mobileSheet ? "" : "hidden lg:block"}`} aria-label="Hoja de respuestas" data-testid="hoja-panel">
            <HojaRespuestas questions={questions} answers={answers} current={index} onMark={mark} onJump={jump} />
            <button
              type="button"
              onClick={() => (blank > 0 ? setConfirmOpen(true) : deliver(false))}
              className="btn-primary w-full"
              data-testid="entregar-hoja"
            >
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" /> Entregar hoja de respuestas
            </button>
          </aside>
        </div>

        {/* En móvil, entregar también al pie del cuadernillo */}
        {!mobileSheet && (
          <button
            type="button"
            onClick={() => (blank > 0 ? setConfirmOpen(true) : deliver(false))}
            className="btn-secondary w-full lg:hidden"
          >
            Entregar hoja de respuestas
          </button>
        )}

        {confirmOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4" role="dialog" aria-modal="true" aria-labelledby="confirmar-t">
            <div className="w-full max-w-sm rounded-xl bg-white p-5">
              <h2 id="confirmar-t" className="font-['Lexend'] text-lg font-bold text-foreground">¿Entregar la hoja?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Te {blank === 1 ? "queda 1 pregunta" : `quedan ${blank} preguntas`} en blanco. Puedes volver y marcarlas, o entregar así.
              </p>
              <div className="mt-4 grid gap-2">
                <button type="button" className="btn-secondary w-full" onClick={() => setConfirmOpen(false)}>Volver a la hoja</button>
                <button type="button" className="btn-primary w-full" onClick={() => deliver(false)} data-testid="confirmar-entrega">Entregar de todos modos</button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
