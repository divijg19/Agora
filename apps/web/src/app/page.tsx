import { Suspense } from "react";
import { Navbar } from "@/components/Navbar";
import { RosterSection } from "@/components/RosterSection";
import { WakeUpPing } from "@/components/WakeUpPing";
import { urls } from "@/lib/endpoints";

const MARQUEE_SLOGANS = [
  '"DATA OVER FEELINGS."',
  '"TRUTH BEYOND THE SPREADSHEET."',
  '"ENTROPY ALWAYS WINS."',
  '"PROGRESS IS THE ONLY ABSOLUTE."',
];

const FEATURES = [
  {
    title: "Structured turns",
    detail: "Deterministic turn order and intent. No rambling chat loops.",
  },
  {
    title: "Personas with bias",
    detail: "Each fighter argues with a fixed voice, strategy, and weakness.",
  },
  {
    title: "Live verdict",
    detail: "Watch the duel, then get a decisive AI judge call.",
  },
] as const;

function MarqueeSegment({ duplicate = false }: { duplicate?: boolean }) {
  return (
    <div className="marquee-segment" aria-hidden={duplicate || undefined}>
      {MARQUEE_SLOGANS.flatMap((slogan, index) => [
        <span key={`s-${slogan}`} className="text-4xl font-mono text-gray-500">
          {slogan}
        </span>,
        <span
          key={`v-${slogan}`}
          className={`text-4xl font-black italic ${
            index % 2 === 0 ? "text-agora-red" : "text-agora-blue"
          }`}
        >
          VS
        </span>,
      ])}
    </div>
  );
}

export default function Home() {
  return (
    <main className="min-h-[200vh] bg-agora-bg text-agora-text selection:bg-agora-red">
      <WakeUpPing />
      <Navbar />

      <section className="min-h-dvh pt-14 pb-8 flex flex-col items-center justify-center relative overflow-hidden px-4">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,60,60,0.1)_0%,transparent_50%)] pointer-events-none" />

        <h1 className="mt-16 md:mt-20 text-[10vw] md:text-[9vw] leading-none font-black italic tracking-tighter text-center mix-blend-difference z-10">
          WHERE IDEAS
          <br />
          <span className="text-transparent bg-clip-text bg-linear-to-r from-agora-red to-orange-500">
            FIGHT.
          </span>
        </h1>

        <p className="mt-8 text-xl md:text-2xl font-mono text-gray-400 tracking-widest max-w-2xl text-center z-10 uppercase">
          Pick two AI fighters. Set the topic. Watch a real argument play out.
        </p>

        <a
          href={urls.arena}
          className="mt-10 px-4 sm:px-12 py-5 text-center border-2 border-white/20 bg-white/5 backdrop-blur-sm hover:bg-white hover:text-black transition-all text-2xl font-bold tracking-[0.2em] uppercase z-10"
        >
          Enter the Arena
        </a>
      </section>

      <section className="py-12 border-y border-white/10 bg-agora-panel overflow-hidden whitespace-nowrap">
        <div className="marquee-track">
          <MarqueeSegment />
          <MarqueeSegment duplicate />
        </div>
      </section>

      <section id="features" className="py-24 px-8 border-b border-white/10">
        <div className="max-w-6xl mx-auto">
          <p className="text-sm font-mono tracking-[0.3em] text-gray-500 uppercase mb-4">
            How it works
          </p>
          <h2 className="text-4xl md:text-6xl font-black italic tracking-tight mb-12 uppercase">
            Six turns. One verdict.
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="border border-white/10 bg-black/40 p-6"
              >
                <h3 className="text-xl font-bold uppercase tracking-wide mb-3">
                  {feature.title}
                </h3>
                <p className="text-gray-400 font-mono leading-relaxed">
                  {feature.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <Suspense fallback={<p role="status">Loading fighters…</p>}>
        <RosterSection />
      </Suspense>
    </main>
  );
}
