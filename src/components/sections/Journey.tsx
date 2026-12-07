"use client";

import { useRef, useState } from "react";
import { gsap, useGSAP, MQ, ScrollTrigger } from "@/lib/gsap";
import { journey } from "@/data/site";
import { RevealSection } from "../motion";
import { SectionHeading } from "../ui";
import { PixelCluster } from "../ornaments";

/* Drawn-path timeline (scrolltide "drawn" pattern): one node per milestone, legs ink in order. */
const NODES: [number, number][] = [
  [70, 400],
  [215, 170],
  [365, 340],
  [505, 125],
  [655, 315],
  [800, 145],
  [935, 370],
];
const LEGS = NODES.slice(1).map(([x1, y1], i) => {
  const [x0, y0] = NODES[i]!;
  return `M${x0} ${y0} C${x0 + 75} ${y0} ${x1 - 75} ${y1} ${x1} ${y1}`;
});
const YEARS = journey.map((m) => Number(m.period.match(/\d{4}/)?.[0] ?? 2021));
const WINDOW: [number, number] = [0.05, 0.9];
/** Short node labels; unknown places fall back to the full name. */
const SHORT: Record<string, string> = {
  "Proyek mandiri": "Freelance",
  "SAKTI Podcast": "SAKTI",
  "HIMATIF UIN SGD Bandung": "HIMATIF",
  "SABIT Community": "SABIT",
  "PT Len Industri (Persero)": "PT Len",
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const easeOut = (t: number) => 1 - (1 - t) ** 3;

function DrawnStage() {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const el = stage.current;
      if (!el) return;
      const legs = Array.from(el.querySelectorAll<SVGPathElement>("[data-leg]"));
      const nodes = Array.from(el.querySelectorAll<SVGGElement>("[data-node]"));
      const rider = el.querySelector<SVGGElement>("[data-rider]");
      const year = el.querySelector<HTMLSpanElement>("[data-year]");
      const bars = Array.from(el.querySelectorAll<HTMLSpanElement>("[data-bar]"));
      let current = 0;

      const mm = gsap.matchMedia();
      mm.add(`${MQ.desktop} and ${MQ.motion}`, () => {
        const st = ScrollTrigger.create({
          trigger: el,
          start: "top top",
          end: `+=${journey.length * 45}%`,
          pin: true,
          scrub: true,
          onUpdate: (self) => {
            const span = WINDOW[1] - WINDOW[0];
            const u = clamp((self.progress - WINDOW[0]) / span) * LEGS.length; // 0 → 6
            const step = clamp(Math.floor(u + 0.02), 0, journey.length - 1);

            legs.forEach((path, i) => {
              const k = easeOut(clamp(u - i));
              path.style.strokeDashoffset = String(1 - k);
              if (i === Math.min(Math.floor(u), LEGS.length - 1) && rider) {
                const pt = path.getPointAtLength(path.getTotalLength() * k);
                rider.setAttribute("transform", `translate(${pt.x} ${pt.y})`);
              }
            });
            nodes.forEach((n, i) => n.classList.toggle("is-on", i <= step));
            bars.forEach((b, i) => (b.style.transform = `scaleX(${i <= step ? 1 : 0})`));

            if (year) {
              const i = Math.min(Math.floor(u), YEARS.length - 2);
              const t = clamp(u - i);
              year.textContent = String(Math.round(YEARS[i]! + (YEARS[i + 1]! - YEARS[i]!) * t));
            }
            if (step !== current) {
              current = step;
              setActive(step);
            }
          },
        });
        return () => st.kill();
      });
      return () => mm.revert();
    },
    { scope: stage },
  );

  const m = journey[active]!;
  return (
    <div ref={stage} className="relative h-[100svh] overflow-clip bg-cream/60">
      <div className="mx-auto grid h-full max-w-[1440px] grid-cols-[minmax(0,4fr)_minmax(0,8fr)] items-center gap-10 px-8">
        <div className="flex flex-col gap-8">
          <SectionHeading index="05" eyebrow="Perjalanan" title={<>Dari kamera<br />ke <span className="text-terracotta">timeline.</span></>} />
          <p className="eyebrow flex items-baseline gap-3 text-navy-muted" aria-live="off">
            Tahun <span data-year className="display text-6xl tabular-nums text-terracotta">{YEARS[0]}</span>
          </p>
          <div className="min-h-[220px]" aria-live="polite">
            <p className="eyebrow text-terracotta">{m.period}</p>
            <h3 className="display mt-2 text-4xl">{m.role}</h3>
            <p className="mt-1 font-semibold text-navy-muted">{m.place}</p>
            <p className="mt-3 max-w-md leading-relaxed text-ink-body">{m.story}</p>
          </div>
          <div className="flex gap-1.5" aria-hidden="true">
            {journey.map((x) => (
              <span key={x.role} className="h-1 flex-1 overflow-hidden rounded-full bg-navy-deep/10">
                <span data-bar className="block h-full origin-left scale-x-0 bg-terracotta transition-transform duration-300" />
              </span>
            ))}
          </div>
        </div>

        <svg viewBox="0 0 1000 520" className="w-full overflow-visible" role="img" aria-label={`Garis perjalanan dari ${YEARS[0]} sampai sekarang, ${journey.length} titik.`}>
          <g fill="none" stroke="var(--navy-deep)" strokeOpacity="0.15" strokeWidth="2" strokeDasharray="4 8">
            {LEGS.map((d) => (
              <path key={d} d={d} />
            ))}
          </g>
          <g fill="none" stroke="var(--terracotta)" strokeWidth="4" strokeLinecap="round">
            {LEGS.map((d) => (
              <path key={d} data-leg d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset="1" />
            ))}
          </g>
          {NODES.map(([x, y], i) => (
            <g key={i} data-node className="group/node [&.is-on_rect]:fill-navy-deep [&.is-on_text]:fill-ink">
              <rect x={x - 9} y={y - 9} width={18} height={18} transform={`rotate(45 ${x} ${y})`} fill="var(--bg-canvas)" stroke="var(--navy-deep)" strokeWidth="3" className="transition-colors duration-300" />
              <text x={x} y={y + (y > 260 ? 46 : -30)} textAnchor="middle" className="fill-navy-muted font-sans text-[18px] font-bold transition-colors duration-300">
                {SHORT[journey[i]!.place] ?? journey[i]!.place}
              </text>
            </g>
          ))}
          <g data-rider transform={`translate(${NODES[0]![0]} ${NODES[0]![1]})`}>
            <circle r="18" fill="var(--terracotta)" opacity="0.2" />
            <circle r="7" fill="var(--terracotta)" />
          </g>
        </svg>
      </div>
      <PixelCluster className="absolute bottom-10 right-8" pattern={[[0, 0, 2], [1, 0, 1], [1, 1, 0], [2, 2, 1]]} />
    </div>
  );
}

/** Mobile and reduced-motion fallback: the plain vertical list. */
function JourneyList() {
  return (
    <RevealSection className="relative overflow-clip bg-cream/60 py-24" ariaLabel="Perjalanan">
      <div className="mx-auto grid max-w-[1440px] gap-14 px-4 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:px-8">
        <div>
          <SectionHeading index="05" eyebrow="Perjalanan" title={<>Dari kamera<br />ke <span className="text-terracotta">timeline.</span></>} />
          <p className="mt-6 max-w-sm text-ink-body" data-reveal>
            Organisasi dan kerjaan yang paling banyak ngajarin aku soal desain dan video.
          </p>
        </div>
        <ol className="relative">
          <span aria-hidden="true" className="absolute bottom-2 left-[7px] top-2 w-0.5 bg-terracotta/40" />
          {journey.map((m) => (
            <li key={m.role} data-reveal className="relative pb-12 pl-10 last:pb-0">
              <span aria-hidden="true" className="absolute left-0 top-1.5 h-4 w-4 rotate-45 border-2 border-navy-deep bg-canvas" />
              <p className="eyebrow text-terracotta">{m.period}</p>
              <h3 className="display mt-2 text-3xl">{m.role}</h3>
              <p className="mt-1 font-semibold text-navy-muted">{m.place}</p>
              <p className="mt-3 max-w-xl leading-relaxed text-ink-body">{m.story}</p>
            </li>
          ))}
        </ol>
      </div>
    </RevealSection>
  );
}

export function Journey() {
  return (
    <>
      <section aria-label="Perjalanan" className="hidden md:motion-safe:block">
        <DrawnStage />
      </section>
      <div className="md:motion-safe:hidden">
        <JourneyList />
      </div>
    </>
  );
}
