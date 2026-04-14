"use client";

import Link from "next/link";

const features = [
  {
    title: "AI Slide Generation",
    desc: "Convert raw ideas or text documents into fully realized, professional slide decks in seconds.",
    accent: "text-yellow-300",
  },
  {
    title: "Smart Charts",
    desc: "Dynamic data visualization that automatically adapts to your presentation style and color palette.",
    accent: "text-cyan-300",
  },
  {
    title: "Export to PPT",
    desc: "Seamless workflow export to PowerPoint, Google Slides, or PDF formats.",
    accent: "text-fuchsia-300",
  },
];

export function NovaAboutLanding() {
  const bars = Array.from({ length: 54 }, (_, i) => i);
  const particles = Array.from({ length: 18 }, (_, i) => i);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[#0c0e12] text-[#f8f9fe]">
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="nova-orb nova-orb-a absolute left-[-10%] top-[-10%] h-[60%] w-[60%] rounded-full bg-yellow-400/10 blur-[120px]" />
        <div className="nova-orb nova-orb-b absolute bottom-[-10%] right-[-10%] h-[50%] w-[50%] rounded-full bg-cyan-400/10 blur-[100px]" />
        <div className="nova-orb nova-orb-c absolute right-[10%] top-[20%] h-[40%] w-[40%] rounded-full bg-fuchsia-400/5 blur-[120px]" />
        {particles.map((i) => (
          <span
            key={i}
            className="nova-particle absolute h-1.5 w-1.5 rounded-full bg-cyan-300/50"
            style={{
              left: `${(i * 11) % 100}%`,
              top: `${(i * 17) % 100}%`,
              animationDelay: `${(i % 9) * 0.35}s`,
              animationDuration: `${8 + (i % 6)}s`,
            }}
          />
        ))}
      </div>

      <header className="sticky top-0 z-20 border-b border-white/10 bg-slate-950/60 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-4">
          <div className="text-2xl font-black italic tracking-tight text-yellow-400">NOVA AI</div>
          <nav className="hidden items-center gap-8 md:flex">
            <a className="border-b-2 border-yellow-400 pb-1 font-semibold text-yellow-400" href="#">
              Dashboard
            </a>
            <a className="font-semibold text-slate-400 transition-colors hover:text-slate-200" href="#">
              Gallery
            </a>
            <a className="font-semibold text-slate-400 transition-colors hover:text-slate-200" href="#">
              Templates
            </a>
          </nav>
          <Link
            href="/home"
            className="rounded-full bg-yellow-400 px-6 py-2.5 text-sm font-bold text-black transition hover:brightness-110"
          >
            Create New
          </Link>
        </div>
      </header>

      <main className="relative z-10">
        <section className="px-6 pb-24 pt-24">
          <div className="mx-auto flex w-full max-w-6xl flex-col items-center text-center">
            <div className="nova-float mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1.5">
              <span className="h-2 w-2 rounded-full bg-cyan-300" />
              <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-zinc-300">V2.0 is now live</span>
            </div>
            <h1 className="max-w-5xl text-5xl font-black leading-[0.95] tracking-tight md:text-7xl">
              Create Stunning Presentations with <span className="italic text-yellow-400">NOVA AI</span>
            </h1>
            <p className="mt-8 max-w-2xl text-base text-zinc-300 md:text-xl">
              Orchestrate your vision into high-impact visual narratives. The digital concierge for world-class
              presentations.
            </p>
            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                href="/home"
                className="nova-btn-glow rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 px-10 py-4 text-lg font-black text-black shadow-[0_0_35px_rgba(254,215,76,0.25)] transition hover:-translate-y-0.5"
              >
                Open NOVA
              </Link>
              <Link
                href="/home"
                className="rounded-full border border-white/20 bg-white/5 px-10 py-4 text-lg font-bold text-white transition hover:bg-white/10"
              >
                Watch Demo
              </Link>
            </div>

            <div className="relative mt-16 w-full max-w-5xl overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#0b1016]/85 p-5 shadow-[0_20px_80px_rgba(0,0,0,0.55)]">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-xl font-bold text-cyan-100">Realtime Signal Monitor</h3>
                <div className="rounded-full border border-cyan-300/30 bg-cyan-400/10 px-3 py-1 text-xs font-bold text-cyan-200">
                  STREAMING
                </div>
              </div>
              <div className="relative h-64 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#08131c] to-[#071017] p-4">
                <div className="absolute inset-x-0 bottom-0 top-4 flex items-end gap-1">
                  {bars.map((i) => (
                    <span
                      key={`hero-bar-${i}`}
                      className="nova-bar flex-1 rounded-t-sm bg-gradient-to-t from-cyan-500/65 via-cyan-300/85 to-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.5)]"
                      style={{
                        height: `${26 + (i % 8) * 8}%`,
                        animationDelay: `${(i % 12) * 0.12}s`,
                        animationDuration: `${1.8 + (i % 7) * 0.22}s`,
                      }}
                    />
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,transparent_0%,rgba(34,211,238,0.08)_35%,transparent_100%)]" />
              </div>
            </div>

            <div className="relative mt-10 grid w-full max-w-5xl grid-cols-1 gap-4 md:grid-cols-3">
              {["150K+ slides generated", "98.7% export fidelity", "46% faster deck creation"].map((metric, i) => (
                <div
                  key={metric}
                  className="nova-float rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-left backdrop-blur"
                  style={{ animationDelay: `${i * 0.3}s` }}
                >
                  <div className="text-xs uppercase tracking-[0.18em] text-zinc-500">Realtime Insight</div>
                  <div className="mt-2 text-lg font-bold text-white">{metric}</div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 py-16">
          <div className="mx-auto w-full max-w-6xl">
            <h2 className="text-4xl font-bold">The Future of Storytelling.</h2>
            <p className="mt-3 max-w-xl text-zinc-400">
              Built for designers, executives, and visionaries who demand excellence in every slide.
            </p>
            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {features.map((feature, i) => (
                <article
                  key={feature.title}
                  className="nova-card-shine rounded-2xl border border-white/10 bg-white/[0.04] p-8 backdrop-blur"
                  style={{ animationDelay: `${i * 0.25}s` }}
                >
                  <div className={`text-lg font-bold ${feature.accent}`}>{feature.title}</div>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-300">{feature.desc}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="px-6 pb-24 pt-12">
          <div className="nova-float mx-auto w-full max-w-4xl rounded-3xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-12 text-center">
            <h3 className="text-4xl font-black italic tracking-tight md:text-5xl">Ready to orchestrate your vision?</h3>
            <Link
              href="/home"
              className="nova-btn-glow mt-8 inline-flex rounded-full bg-yellow-400 px-10 py-4 text-lg font-black text-black transition hover:brightness-110"
            >
              Start Creating Free
            </Link>
            <p className="mt-6 text-[11px] uppercase tracking-[0.18em] text-zinc-400">No credit card required. Cancel anytime.</p>
          </div>
        </section>
      </main>

      <style jsx>{`
        .nova-orb {
          animation: novaDrift 18s ease-in-out infinite alternate;
        }
        .nova-orb-b {
          animation-delay: -6s;
        }
        .nova-orb-c {
          animation-delay: -10s;
        }
        .nova-particle {
          animation-name: novaParticle;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
        }
        .nova-float {
          animation: novaFloat 6s ease-in-out infinite;
        }
        .nova-btn-glow {
          box-shadow: 0 0 24px rgba(250, 204, 21, 0.25);
          animation: novaGlow 2.3s ease-in-out infinite;
        }
        .nova-card-shine {
          position: relative;
          overflow: hidden;
          animation: novaFloat 7s ease-in-out infinite;
        }
        .nova-card-shine::after {
          content: "";
          position: absolute;
          inset: -120% -40% auto;
          height: 70%;
          transform: rotate(18deg);
          background: linear-gradient(
            90deg,
            transparent 0%,
            rgba(255, 255, 255, 0.08) 45%,
            rgba(255, 255, 255, 0.2) 50%,
            rgba(255, 255, 255, 0.08) 55%,
            transparent 100%
          );
          animation: novaShine 5.5s linear infinite;
        }
        .nova-bar {
          animation-name: novaBar;
          animation-iteration-count: infinite;
          animation-timing-function: ease-in-out;
          transform-origin: bottom center;
        }

        @keyframes novaBar {
          0%,
          100% {
            transform: scaleY(0.45);
            opacity: 0.45;
          }
          50% {
            transform: scaleY(1.08);
            opacity: 1;
          }
        }
        @keyframes novaGlow {
          0%,
          100% {
            box-shadow: 0 0 20px rgba(250, 204, 21, 0.2);
          }
          50% {
            box-shadow: 0 0 42px rgba(250, 204, 21, 0.42);
          }
        }
        @keyframes novaFloat {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-6px);
          }
        }
        @keyframes novaShine {
          0% {
            transform: translateX(-180%) rotate(18deg);
          }
          100% {
            transform: translateX(220%) rotate(18deg);
          }
        }
        @keyframes novaDrift {
          0% {
            transform: translate3d(0, 0, 0) scale(1);
          }
          100% {
            transform: translate3d(3%, -2%, 0) scale(1.06);
          }
        }
        @keyframes novaParticle {
          0%,
          100% {
            transform: translateY(0) scale(1);
            opacity: 0.15;
          }
          50% {
            transform: translateY(-22px) scale(1.35);
            opacity: 0.7;
          }
        }
      `}</style>
    </div>
  );
}
