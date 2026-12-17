import RichText from "@/components/RichText";
import { useEffect, useMemo, useState } from 'react';
import { useActiveTimer } from '@/hooks/useActiveTimer';
import { Link, useSearch } from 'wouter';
import { motion } from 'framer-motion';
import { ClipboardList, ChevronRight, RotateCcw, CheckCircle2, Lightbulb, PenLine, Flag, Home as HomeIcon, Shuffle, Trophy, TrendingUp, BookOpen } from 'lucide-react';
import { useProgress } from '@/contexts/ProgressContext';
import QuestionView from '@/components/QuestionView';
import {
  AREA_IDS, AREA_INFO, COMPETENCIAS, DIFFICULTY_LABEL, allQuestions, getQuestions, questionsByArea,
  type AreaId, type Question,
} from '@/data/questions';
import AreaIcon from '@/components/AreaIcon';
import EasyRecovery from '@/components/EasyRecovery';
import { TRAPS } from '@/data/questions/types';
import { withMotion } from '@/components/withMotion';
import { recommendedArea, nextLesson } from '@/lib/reto';
import { ANSWERING_GOAL_MS, formatMs } from '@/lib/streaks';
import { DAILY_XP_CAP, xpToday } from '@/lib/xp';

type Phase = 'setup' | 'running' | 'summary';
type AreaFilter = AreaId | 'todas';
const SIZES = [5, 10, 0] as const; // 0 = todas

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Arma la sesión: primero hace resurgir preguntas falladas antes y luego completa con nuevas. */
function buildSession(pool: Question[], missed: Set<string>, size: number, onlyMissed: boolean): Question[] {
  const failed = shuffle(pool.filter(q => missed.has(q.id)));
  if (onlyMissed) return size ? failed.slice(0, size) : failed;
  const fresh = shuffle(pool.filter(q => !missed.has(q.id)));
  if (!size) return shuffle([...failed, ...fresh]);
  const fromFailed = failed.slice(0, Math.ceil(size / 2));
  const picked = [...fromFailed, ...fresh.slice(0, size - fromFailed.length)];
  if (picked.length < size) picked.push(...failed.slice(fromFailed.length, fromFailed.length + size - picked.length));
  return shuffle(picked);
}

function isAreaId(v: string | null): v is AreaId {
  return !!v && (AREA_IDS as string[]).includes(v);
}

function Practica() {
  const params = new URLSearchParams(useSearch());
  const areaParam = params.get('area');
  const repasoParam = params.get('repaso') === '1';
  const retoParam = params.get('reto') === '1';
  const trampaParam = params.get('trampa');
  const recuperarParam = params.get('recuperar');
  const { progress, loaded, recordAnswer, trackChallengeTime, trackChallengeQuestion } = useProgress();
  const missedIds = useMemo(() => new Set(Object.keys(progress.missedQuestions)), [progress.missedQuestions]);

  const [phase, setPhase] = useState<Phase>('setup');
  useActiveTimer(phase === 'running', ms => trackChallengeTime('answering', ms));
  const [area, setArea] = useState<AreaFilter>(isAreaId(areaParam) ? areaParam : repasoParam || areaParam === 'todas' ? 'todas' : 'matematicas');
  const [difficulty, setDifficulty] = useState<0 | 1 | 2 | 3>(0);
  const [competencia, setCompetencia] = useState('');
  const [size, setSize] = useState<number>(10);
  const [session, setSession] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  /** Sesión de «puntos fáciles por recuperar»: cuántas había al empezar. */
  const [recovering, setRecovering] = useState(0);

  const areaPool = area === 'todas' ? allQuestions : questionsByArea[area];
  const competencias = area === 'todas' ? [] : COMPETENCIAS[area].filter(c => areaPool.some(q => q.competencia === c));
  const pool = areaPool.filter(
    q => (!difficulty || q.difficulty === difficulty) && (!competencia || q.competencia === competencia)
  );
  const missedInPool = pool.filter(q => missedIds.has(q.id)).length;
  const missedTotal = missedIds.size;

  const start = (questions: Question[], recovery = false) => {
    if (questions.length === 0) return;
    setRecovering(recovery ? questions.length : 0);
    setSession(questions);
    setIndex(0);
    setAnswers({});
    setPhase('running');
    window.scrollTo({ top: 0 });
  };

  // Reto de hoy: 3 preguntas del área recomendada. La primera vez, fáciles; después,
  // primero las que falló antes (repaso) y luego nuevas de nivel básico o intermedio.
  const retoArea = recommendedArea({
    diagnostic: progress.diagnostic,
    areaStats: progress.areaStats,
    completedLessonIds: progress.completedLessons.map(l => l.lessonId),
    daysDone: progress.streakState.days.length,
  });
  const retoSession = (n: number, exclude: string[] = []) => {
    const first = progress.streakState.days.length === 0;
    const pool = questionsByArea[retoArea].filter(q => (first ? q.difficulty === 1 : q.difficulty <= 2) && !exclude.includes(q.id));
    return buildSession(pool.length >= n ? pool : questionsByArea[retoArea].filter(q => !exclude.includes(q.id)), missedIds, n, false);
  };

  // Enlace directo /practica?repaso=1: arranca el repaso de errores de una vez
  // Espera a que cargue el progreso guardado (el HTML prerenderizado arranca vacío).
  useEffect(() => {
    if (!loaded) return;
    if (retoParam && phase === 'setup' && session.length === 0) {
      start(retoSession(3));
      return;
    }
    if (recuperarParam && phase === 'setup' && session.length === 0) {
      start(getQuestions(recuperarParam.split(',').slice(0, 20)), true);
      return;
    }
    if (trampaParam && trampaParam in TRAPS && phase === 'setup' && session.length === 0) {
      const withTrap = allQuestions.filter(q => q.options.some(o => o.trampa === trampaParam));
      start(buildSession(withTrap, missedIds, 5, false));
      return;
    }
    if (repasoParam && missedTotal > 0 && phase === 'setup' && session.length === 0) {
      start(buildSession(allQuestions, missedIds, 0, true));
    }
  }, [loaded]);

  const question = session[index];
  const selected = question ? answers[question.id] ?? null : null;
  const answered = selected !== null;

  const select = (optionId: string) => {
    if (!question || answered) return;
    if (question.options.find(o => o.id === optionId)?.ejemplo) return;
    setAnswers(prev => ({ ...prev, [question.id]: optionId }));
    recordAnswer(question, optionId === question.answer, optionId);
    trackChallengeQuestion();
  };

  const next = () => {
    if (index < session.length - 1) {
      setIndex(i => i + 1);
      window.scrollTo({ top: 0 });
    } else {
      setPhase('summary');
      window.scrollTo({ top: 0 });
    }
  };

  // Atajos de teclado: A–D o 1–4 para responder, Enter para seguir
  useEffect(() => {
    if (phase !== 'running' || !question) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      const k = e.key.toLowerCase();
      const byLetter = question.options.find(o => o.id === k && !o.ejemplo);
      const byNumber = /^[1-9]$/.test(k) ? question.options.filter(o => !o.ejemplo)[Number(k) - 1] : undefined;
      if (!answered && (byLetter || byNumber)) select((byLetter ?? byNumber)!.id);
      else if (answered && e.key === 'Enter') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---------- Resumen del reto ----------
  if (phase === 'summary' && retoParam) {
    const done = session.filter(q => answers[q.id] !== undefined);
    const ok = done.filter(q => answers[q.id] === q.answer).length;
    const today = progress.streakState.today;
    const xp = xpToday(progress.xpDay);
    const lesson = nextLesson(retoArea, progress.completedLessons.map(l => l.lessonId));
    const missingMs = Math.max(0, ANSWERING_GOAL_MS - today.answeringMs);
    return (
      <div className="max-w-xl mx-auto space-y-5" data-testid="reto-resumen">
        <div className="text-center pt-2">
          <span className="icon-tile anim-pop mx-auto h-14 w-14 rounded-2xl bg-brand-soft text-green-700" aria-hidden="true">
            <CheckCircle2 className="h-7 w-7" strokeWidth={1.75} />
          </span>
          <h1 className="page-title mt-3">{today.completed ? 'Reto de hoy cumplido' : 'Práctica lista'}</h1>
          <p className="mt-1 text-muted-foreground">
            Respondiste {done.length} {done.length === 1 ? 'pregunta' : 'preguntas'} de {AREA_INFO[retoArea].label.toLowerCase()} y te fue bien en {ok}.
          </p>
        </div>
        <div className="card p-4 text-sm">
          <p className="flex items-center justify-between"><span className="text-muted-foreground">XP de hoy</span><strong className="tabular-nums text-foreground">{xp} de {DAILY_XP_CAP}</strong></p>
          {xp >= DAILY_XP_CAP && <p className="mt-1 text-xs text-muted-foreground">Ya ganaste todo el XP de hoy. Si quieres seguir, practica tranquilo; mañana hay más.</p>}
        </div>
        {!today.completed && !today.answeringDone && (
          <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <p className="font-semibold text-foreground">Para cerrar el día te falta {formatMs(missingMs)} de práctica.</p>
            <p className="mt-1 text-muted-foreground">Una pregunta más suele bastar.</p>
            <button type="button" className="btn-primary mt-3 w-full" onClick={() => {
              const extra = retoSession(1, session.map(q => q.id));
              if (extra.length) { setSession(s => [...s, ...extra]); setIndex(session.length); setPhase('running'); window.scrollTo({ top: 0 }); }
            }}>
              Una pregunta más <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        )}
        {!today.completed && today.answeringDone && !today.readingDone && (
          <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <p className="font-semibold text-foreground">Te falta la lectura para cerrar el día.</p>
            <Link href={`/${lesson.module.id}?leccion=${lesson.lesson.id}&reto=1`} className="btn-primary mt-3 w-full">
              Leer «{lesson.lesson.title}» <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </Link>
          </div>
        )}
        <Link href="/inicio" className={today.completed ? 'btn-primary w-full' : 'btn-secondary w-full'}>
          <HomeIcon className="h-5 w-5" aria-hidden="true" /> Volver al plan de hoy
        </Link>
      </div>
    );
  }

  // ---------- Resumen ----------
  if (phase === 'summary') {
    const done = session.filter(q => answers[q.id] !== undefined);
    const correct = done.filter(q => answers[q.id] === q.answer);
    const wrong = done.filter(q => answers[q.id] !== q.answer);
    const pct = done.length ? Math.round((correct.length / done.length) * 100) : 0;
    const easyWrong = wrong.filter(q => q.difficulty === 1);
    const byComp = new Map<string, { ok: number; total: number }>();
    for (const q of done) {
      const c = byComp.get(q.competencia) ?? { ok: 0, total: 0 };
      c.total++;
      if (answers[q.id] === q.answer) c.ok++;
      byComp.set(q.competencia, c);
    }

    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center py-4">
          <span className={`icon-tile mb-3 h-14 w-14 rounded-2xl ${pct >= 70 ? 'bg-brand-soft text-green-700' : 'bg-navy/10 text-navy'}`} aria-hidden="true">
            {pct >= 70 ? <Trophy className="h-7 w-7" strokeWidth={1.75} /> : pct >= 50 ? <TrendingUp className="h-7 w-7" strokeWidth={1.75} /> : <BookOpen className="h-7 w-7" strokeWidth={1.75} />}
          </span>
          <h1 className="page-title">Resumen de la sesión</h1>
          <div className="text-5xl font-bold text-primary font-['Lexend'] mt-3">{pct}%</div>
          <p className="text-muted-foreground mt-2">
            {correct.length} de {done.length} correctas{done.length < session.length ? ` (respondiste ${done.length} de ${session.length})` : ''}
          </p>
        </div>

        {recovering > 0 && (
          <section className="card p-5" data-testid="recuperadas">
            <h2 className="section-title">Recuperaste {correct.length} de {recovering}</h2>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
              <div className="progress-fill h-full rounded-full bg-brand" style={{ width: `${(correct.length / recovering) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {correct.length === recovering ? 'Todas recuperadas. Esos puntos ya son tuyos.' : 'Las que faltan siguen guardadas en tu repaso.'}
            </p>
          </section>
        )}

        {recovering === 0 && <EasyRecovery questions={easyWrong} onStart={() => start(shuffle(easyWrong), true)} />}

        {byComp.size > 0 && (
          <section className="card p-4">
            <h2 className="font-bold font-['Lexend'] text-foreground mb-3">Por competencia</h2>
            <div className="space-y-3">
              {[...byComp.entries()].map(([comp, v]) => (
                <div key={comp}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-foreground">{comp}</span>
                    <span className="font-semibold text-foreground">{v.ok}/{v.total}</span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div className="progress-fill h-full bg-brand rounded-full" style={{ width: `${(v.ok / v.total) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section>
          <h2 className="font-bold font-['Lexend'] text-foreground mb-3">
            {wrong.length ? `Repasa tus errores (${wrong.length})` : '¡Sin errores en esta sesión!'}
          </h2>
          {wrong.length > 0 && (
            <p className="text-sm text-muted-foreground mb-3">
              Estas preguntas quedaron guardadas y volverán a aparecer en tus próximas sesiones hasta que las respondas bien.
            </p>
          )}
          <div className="space-y-3">
            {wrong.map(q => {
              const yours = q.options.find(o => o.id === answers[q.id]);
              const right = q.options.find(o => o.id === q.answer);
              return (
                <details key={q.id} className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 group">
                  <summary className="cursor-pointer list-none flex items-start gap-2">
                    <Lightbulb className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" aria-hidden="true" />
                    <span className="text-sm font-semibold text-foreground"><RichText text={q.enunciado} inline /></span>
                  </summary>
                  <div className="mt-3 space-y-2 text-sm pl-7">
                    <p><span className="font-semibold text-amber-800">Tu respuesta:</span> {yours?.id.toUpperCase()}. {yours?.text}</p>
                    {yours?.trampa && (
                      <p><span className="mr-1 inline-flex rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">{TRAPS[yours.trampa].nombre}</span>{yours.porQueNo}</p>
                    )}
                    <p><span className="font-semibold text-green-700">Correcta:</span> {right?.id.toUpperCase()}. {right?.text}</p>
                    <p className="text-foreground">{q.explanation}</p>
                    <p className="text-xs text-muted-foreground"><span className="font-semibold">El truco:</span> {q.tip}</p>
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <div className="grid gap-3">
          {wrong.length > 0 && (
            <button
              type="button"
              onClick={() => start(shuffle(wrong))}
              className="btn-primary w-full"
            >
              <RotateCcw className="w-5 h-5" aria-hidden="true" /> Volver a intentar mis errores
            </button>
          )}
          <button
            type="button"
            onClick={() => setPhase('setup')}
            className="btn-secondary w-full"
          >
            <PenLine className="w-5 h-5" aria-hidden="true" /> Nueva sesión
          </button>
          <Link href="/" className="w-full flex items-center justify-center gap-2 text-muted-foreground py-2 text-sm hover:text-foreground">
            <HomeIcon className="w-4 h-4" aria-hidden="true" /> Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  // ---------- Pregunta ----------
  if (phase === 'running' && question) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-lg font-bold font-['Lexend'] text-foreground">{retoParam ? 'Reto de hoy · práctica' : 'Modo práctica'}</h1>
          <button
            type="button"
            onClick={() => setPhase('summary')}
            className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            <Flag className="w-4 h-4" aria-hidden="true" /> Terminar
          </button>
        </div>
        <div className="text-sm font-semibold text-foreground">
          Pregunta {index + 1} de {session.length}
        </div>
        <div className="h-2 bg-muted rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={session.length} aria-valuenow={index}>
          <motion.div animate={{ width: `${(index / session.length) * 100}%` }} className="h-full bg-primary rounded-full" />
        </div>
        {progress.missedQuestions[question.id] && !answered && (
          <p className="text-xs font-semibold text-orange-700 bg-orange-50 border border-orange-200 rounded-lg px-3 py-1.5 inline-block">
            Ya fallaste esta pregunta antes. Esta vez vas con ventaja.
          </p>
        )}

        <QuestionView question={question} selected={selected} answered={answered} onSelect={select} showMeta />

        {answered && (
          <motion.button
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            type="button"
            onClick={next}
            className="btn-primary w-full"
          >
            {index < session.length - 1 ? <>Siguiente pregunta <ChevronRight className="w-5 h-5" /></> : <>Ver resumen <CheckCircle2 className="w-5 h-5" /></>}
          </motion.button>
        )}
      </div>
    );
  }

  // ---------- Configuración ----------
  const chip = (active: boolean) =>
    `px-3 py-2 rounded-xl border text-sm font-medium transition-colors ${
      active ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:border-primary/40'
    }`;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="page-title">Modo práctica</h1>
        <p className="text-muted-foreground mt-1">
          Elige un área y responde una pregunta a la vez. Verás si acertaste, la explicación y un consejo al instante.
        </p>
      </div>

      <Link href="/cuadernillo" className="card flex items-center gap-3 p-4 transition-colors hover:border-navy/30" data-testid="enlace-cuadernillo">
        <span className="icon-tile bg-navy/5 text-navy" aria-hidden="true"><ClipboardList className="h-5 w-5" strokeWidth={1.75} /></span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-semibold text-foreground">Modo cuadernillo (hoja de respuestas)</span>
          <span className="block text-xs text-muted-foreground">Practica como en papel: lee el cuadernillo y rellena los óvalos de la hoja.</span>
        </span>
        <ChevronRight className="h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />
      </Link>

      {missedTotal > 0 && (
        <div className="flex items-center justify-between gap-3 bg-orange-50 border border-orange-200 rounded-xl p-4">
          <div>
            <p className="font-semibold text-sm text-orange-900">Tienes {missedTotal} {missedTotal === 1 ? 'pregunta' : 'preguntas'} por repasar</p>
            <p className="text-xs text-orange-800">Preguntas que fallaste en lecciones, práctica o simulacro.</p>
          </div>
          <button
            type="button"
            onClick={() => start(buildSession(allQuestions, missedIds, 0, true))}
            className="flex-shrink-0 inline-flex items-center gap-1 bg-orange-600 text-white px-3 py-2 rounded-xl text-sm font-bold hover:bg-orange-700"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" /> Repasar
          </button>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="font-bold font-['Lexend'] text-foreground mb-2">1. Área</legend>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {AREA_IDS.map(a => (
            <button
              key={a}
              type="button"
              aria-pressed={area === a}
              onClick={() => { setArea(a); setCompetencia(''); }}
              className={`${chip(area === a)} text-left`}
            >
              <span className="flex items-center gap-2"><AreaIcon area={a} size="sm" />{AREA_INFO[a].label}</span>
              <span className="mt-1 block text-xs opacity-75">{questionsByArea[a].length} preguntas</span>
            </button>
          ))}
          <button type="button" aria-pressed={area === 'todas'} onClick={() => { setArea('todas'); setCompetencia(''); }} className={`${chip(area === 'todas')} text-left`}>
            <span className="flex items-center gap-2"><span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-navy/10 text-navy" aria-hidden="true"><Shuffle className="h-4 w-4" strokeWidth={1.75} /></span>Todas las áreas</span>
            <span className="mt-1 block text-xs opacity-75">{allQuestions.length} preguntas</span>
          </button>
        </div>
      </fieldset>

      <fieldset>
        <legend className="font-bold font-['Lexend'] text-foreground mb-2">2. Nivel (opcional)</legend>
        <div className="flex flex-wrap gap-2">
          {([0, 1, 2, 3] as const).map(d => (
            <button key={d} type="button" aria-pressed={difficulty === d} onClick={() => setDifficulty(d)} className={chip(difficulty === d)}>
              {d === 0 ? 'Todos' : DIFFICULTY_LABEL[d]}
            </button>
          ))}
        </div>
      </fieldset>

      {competencias.length > 1 && (
        <div>
          <label htmlFor="competencia" className="font-bold font-['Lexend'] text-foreground block mb-2">3. Competencia (opcional)</label>
          <select
            id="competencia"
            value={competencia}
            onChange={e => setCompetencia(e.target.value)}
            className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground"
          >
            <option value="">Todas las competencias</option>
            {competencias.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
      )}

      <fieldset>
        <legend className="font-bold font-['Lexend'] text-foreground mb-2">Preguntas por sesión</legend>
        <div className="flex flex-wrap gap-2">
          {SIZES.map(s => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={chip(size === s)}>
              {s === 0 ? 'Todas' : s}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="bg-muted/50 rounded-xl p-4 border border-border text-sm text-foreground">
        {pool.length === 0 ? (
          <p>No hay preguntas con esos filtros. Prueba con otro nivel o competencia.</p>
        ) : (
          <p>
            Hay <strong>{pool.length}</strong> {pool.length === 1 ? 'pregunta disponible' : 'preguntas disponibles'} con estos filtros
            {missedInPool > 0 && <> (incluye {missedInPool} que fallaste antes y saldrán primero)</>}.
          </p>
        )}
      </div>

      <button
        type="button"
        disabled={pool.length === 0}
        onClick={() => start(buildSession(pool, missedIds, size, false))}
        className="btn-primary w-full"
      >
        <PenLine className="w-5 h-5" aria-hidden="true" /> Empezar práctica
      </button>

      <p className="text-xs text-muted-foreground">
        Las preguntas son originales de ProICFES o vienen de nuestras lecciones; están alineadas con las competencias del Saber 11, pero no son preguntas oficiales del ICFES.
      </p>
    </div>
  );
}

export default withMotion(Practica);
