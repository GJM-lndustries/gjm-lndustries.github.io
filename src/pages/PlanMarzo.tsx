import { useState } from "react";
import { Link } from "wouter";
import { CalendarClock, Check, ClipboardCheck, Copy, FileText, Info, Lock, Minus, Users, Video } from "lucide-react";

const DIAGNOSTICO = "/meta?paso=diagnostico";

const INCLUYE = [
  "Un plan semanal armado según tus áreas más débiles, que se ajusta con tus resultados.",
  "Un simulacro cada 2 semanas, con un informe por área y competencia.",
  "Ese informe también le llega a tu mamá, papá o acudiente, en palabras claras.",
  "Plan 100 % autoservicio: lo usas a tu ritmo, sin seguimiento manual uno a uno.",
  "Todo lo de ProICFES: lecciones, práctica con explicación, trampas frecuentes y simulacros.",
];
const NO_INCLUYE = [
  "No garantiza un puntaje. Nadie puede prometerlo con honestidad: depende de tu práctica.",
  "No incluye la inscripción al examen. Esa la hace tu colegio ante el ICFES y tiene su propia tarifa.",
  "No incluye clases en vivo ni seguimiento manual uno a uno.",
  "No es un curso oficial del ICFES: ProICFES es independiente.",
];

const MENSAJE = "Hola. Estoy usando ProICFES para prepararme para el ICFES de abril. Tienen un Plan abril 2027 con plan semanal, simulacros con informe para ti y es 100 % autoservicio. Cuesta $14.900 al mes. ¿Lo miramos juntos? proicfes.com.co/plan-abril";

function Precio({ titulo, valor, periodo, detalle, destacado }: { titulo: string; valor: string; periodo: string; detalle: string[]; destacado?: boolean }) {
  return (
    <article className={`card flex flex-col p-6 ${destacado ? "ring-2 ring-navy" : ""}`} data-testid="precio">
      <h3 className="font-['Lexend'] text-base font-semibold text-foreground">{titulo}</h3>
      <p className="mt-3 flex items-baseline gap-1.5">
        <span className="font-['Lexend'] text-4xl font-bold tabular-nums text-navy">{valor}</span>
        <span className="text-sm text-muted-foreground">{periodo}</span>
      </p>
      <ul className="mt-4 flex-1 space-y-2 text-sm text-foreground/90">
        {detalle.map(d => (
          <li key={d} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-700" aria-hidden="true" />{d}</li>
        ))}
      </ul>
      <button type="button" disabled aria-disabled="true" className="btn-secondary mt-6 w-full" data-testid="pago-proximamente">
        <Lock className="h-4 w-4" aria-hidden="true" /> Próximamente
      </button>
      <p className="mt-2 text-center text-xs text-muted-foreground">Todavía no recibimos pagos en línea.</p>
    </article>
  );
}

export default function PlanMarzo() {
  const [copiado, setCopiado] = useState(false);
  const copiar = async () => {
    try { await navigator.clipboard.writeText(MENSAJE); setCopiado(true); } catch { setCopiado(false); }
  };
  return (
    <div className="mx-auto max-w-3xl space-y-10 pb-6">
      <header className="space-y-4 pt-2">
        <p className="eyebrow">Plan abril 2027 · Calendario B · examen el 18 de abril</p>
        <h1 className="font-['Lexend'] text-3xl font-bold leading-tight text-foreground md:text-4xl">
          Prepárate para el ICFES de abril con un plan hecho para ti
        </h1>
        <p className="max-w-2xl text-[17px] text-muted-foreground">
          Empieza con un diagnóstico gratis de 5 preguntas, una por área. Si después quieres el plan, que es 100 % autoservicio, el plan te dice qué estudiar cada semana, te mide cada 2 semanas y le cuenta a tu familia cómo vas.
        </p>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Link href={DIAGNOSTICO} className="btn-primary" data-testid="cta-diagnostico">Haz el diagnóstico gratis</Link>
          <a href="#precios" className="btn-secondary">Ver precios</a>
        </div>
        <p className="text-xs text-muted-foreground">El diagnóstico no pide cuenta ni pago. Toma unos 5 minutos.</p>
      </header>

      <aside className="flex items-start gap-3 rounded-xl border border-amber-300/60 bg-amber-50/60 p-4 text-sm text-foreground" data-testid="aviso-fecha">
        <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-amber-700" aria-hidden="true" />
        <p>
          <strong>El examen de calendario B 2027 es el domingo 18 de abril.</strong> Es la fecha oficial que publicó el ICFES el 23 de noviembre de 2026. La inscripción ordinaria va del 1 de diciembre de 2026 al 29 de enero de 2027; después, del 1 al 12 de febrero, cuesta más. (El calendario A 2027 es el domingo 22 de agosto.) El plan va hasta el día del examen, aunque el ICFES cambie la fecha.{" "}
          <Link href="/cuando-y-cuanto-cuesta" className="font-semibold text-navy underline underline-offset-2">Fechas y tarifas oficiales</Link>
        </p>
      </aside>

      <section aria-labelledby="como" className="space-y-4">
        <h2 id="como" className="font-['Lexend'] text-xl font-bold text-foreground">Cómo funciona</h2>
        <ol className="grid gap-3 md:grid-cols-3">
          {[
            { icon: ClipboardCheck, t: "1. Diagnóstico gratis", d: "5 preguntas, una por área. Ves en qué vas bien y en qué te conviene empezar." },
            { icon: CalendarClock, t: "2. Tu plan semanal", d: "Si te inscribes, cada semana sabes qué practicar primero, según tus áreas débiles." },
            { icon: FileText, t: "3. Simulacro cada 2 semanas", d: "Con informe por área para ti y tu familia" },
          ].map(({ icon: Icon, t, d }) => (
            <li key={t} className="card p-5">
              <Icon className="h-5 w-5 text-navy" aria-hidden="true" />
              <h3 className="mt-3 font-semibold text-foreground">{t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="incluye" className="grid gap-4 md:grid-cols-2">
        <div className="card p-6">
          <h2 id="incluye" className="font-['Lexend'] text-lg font-bold text-foreground">Qué incluye</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-foreground/90" data-testid="incluye">
            {INCLUYE.map(i => <li key={i} className="flex gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-700" aria-hidden="true" />{i}</li>)}
          </ul>
        </div>
        <div className="card p-6">
          <h2 className="font-['Lexend'] text-lg font-bold text-foreground">Qué no incluye</h2>
          <ul className="mt-3 space-y-2.5 text-sm text-foreground/90" data-testid="no-incluye">
            {NO_INCLUYE.map(i => <li key={i} className="flex gap-2"><Minus className="mt-0.5 h-4 w-4 flex-shrink-0 text-muted-foreground" aria-hidden="true" />{i}</li>)}
          </ul>
        </div>
      </section>

      <section id="precios" aria-labelledby="precios-t" className="scroll-mt-20 space-y-4">
        <div>
          <h2 id="precios-t" className="font-['Lexend'] text-xl font-bold text-foreground">Precios</h2>
          <p className="mt-1 text-sm text-muted-foreground">Precios en pesos colombianos. Puedes empezar gratis con el reto diario, la racha y las primeras lecciones.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Precio titulo="Gratis" valor="$0" periodo="siempre"
            detalle={["El reto diario de 5 preguntas.", "Tu racha diaria y el progreso por área.", "Las primeras lecciones, la práctica y los simulacros de ProICFES."]} />
          <Precio titulo="Plan mensual" valor="$14.900" periodo="al mes" destacado
            detalle={["Todo lo que incluye el plan.", "100 % autoservicio, sin seguimiento manual uno a uno.", "Pagas un mes a la vez y decides si sigues.", "Sin permanencia mínima."]} />
        </div>
        <p className="text-sm text-foreground/90">
          Lo gratis sigue siendo gratis: las lecciones, la práctica y los simulacros de ProICFES no cambian si no compras el plan.
        </p>
      </section>

      <section aria-labelledby="familia" className="card space-y-4 p-6" data-testid="familia">
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-navy" aria-hidden="true" />
          <h2 id="familia" className="font-['Lexend'] text-lg font-bold text-foreground">Para mamá, papá o acudiente</h2>
        </div>
        <ul className="space-y-2 text-sm text-foreground/90">
          <li><strong>Qué recibe usted:</strong> cada 2 semanas, un informe del simulacro con las áreas y competencias donde su hijo o hija va mejor y donde necesita más práctica.</li>
          <li><strong>Sin promesas de puntaje:</strong> el resultado depende de la práctica constante. Le mostramos el avance real, no un número garantizado.</li>
          <li><strong>Datos de menores:</strong> si el estudiante es menor de edad, para crear su cuenta se necesita su autorización como mamá, papá o acudiente (Ley 1581 de 2012). Solo pedimos lo necesario.</li>
          <li><strong>Derecho de retracto:</strong> en compras a distancia puede retractarse dentro de los 5 días hábiles siguientes a la compra (Ley 1480 de 2011, art. 47).</li>
          <li><strong>La inscripción al ICFES es aparte:</strong> la hace el colegio y se paga al ICFES.</li>
        </ul>
        <div className="rounded-xl bg-navy/5 p-4">
          <h3 className="font-semibold text-foreground">Si eres estudiante: pídeselo a tu acudiente</h3>
          <p className="mt-1 text-sm text-muted-foreground">Haz primero el diagnóstico gratis y muéstraselo. Si quieres, copia este mensaje y envíaselo tú.</p>
          <blockquote className="mt-3 rounded-lg border border-border bg-card p-3 text-sm text-foreground" data-testid="mensaje-acudiente">{MENSAJE}</blockquote>
          <button type="button" onClick={copiar} className="btn-secondary btn-sm mt-3">
            <Copy className="h-4 w-4" aria-hidden="true" /> {copiado ? "Mensaje copiado" : "Copiar mensaje"}
          </button>
        </div>
      </section>

      <section aria-labelledby="dudas" className="space-y-3">
        <h2 id="dudas" className="font-['Lexend'] text-xl font-bold text-foreground">Dudas frecuentes</h2>
        {[
          ["¿Me garantizan un puntaje?", "No. Ningún curso puede garantizarlo con honestidad. Te damos un plan, práctica y mediciones cada 2 semanas para que veas tu avance."],
          ["¿Y si el ICFES cambia la fecha?", "El plan se paga mes a mes: pagas un mes a la vez y decides si sigues, aunque el ICFES cambie la fecha."],
          ["¿El plan incluye clases o acompañamiento personal?", "No. Es un plan 100 % autoservicio: tú sigues el plan semanal, haces los simulacros y revisas tus informes, sin seguimiento manual uno a uno."],
          ["¿Cómo pago?", "Todavía no recibimos pagos en línea. Cuando esté listo, lo anunciaremos en esta página."],
        ].map(([q, a]) => (
          <details key={q} className="card group p-4">
            <summary className="cursor-pointer font-semibold text-foreground">{q}</summary>
            <p className="mt-2 text-sm text-muted-foreground">{a}</p>
          </details>
        ))}
      </section>

      <section className="card flex flex-col items-start gap-3 p-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <Video className="mt-0.5 h-5 w-5 flex-shrink-0 text-navy" aria-hidden="true" />
          <p className="text-sm text-foreground">Empieza por lo gratis: el diagnóstico te dice por dónde arrancar, compres o no el plan.</p>
        </div>
        <Link href={DIAGNOSTICO} className="btn-primary">Haz el diagnóstico gratis</Link>
      </section>
    </div>
  );
}
