import type { ReactNode } from 'react'
import { ArrowRight, CheckCircle2, Clock3, Layers, Sparkles } from 'lucide-react'
import { ZenBoardLogo } from './ZenBoardLogo'

type ZenAuthLayoutProps = {
  mode: 'login' | 'signup'
  children: ReactNode
}

const showcaseCopy = {
  login: {
    headline: 'Master Your Workflow, One Card at a Time',
    subtext:
      'Pick up right where your team left off with crisp swimlanes, real-time priorities, and calm focus.',
  },
  signup: {
    headline: 'Build Your Workspace, Ship Ideas Faster',
    subtext:
      'Turn scattered notes into structured visual boards and move every deliverable smoothly from backlog to done.',
  },
} as const

export function ZenAuthLayout({ mode, children }: ZenAuthLayoutProps) {
  const copy = showcaseCopy[mode]

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#F0FDF4] text-[#0F172A]">
      {/* Subtle atmospheric mint & ocean cyan background glows */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden lg:hidden">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-emerald-300/25 blur-3xl" />
        <div className="absolute -right-24 top-1/3 h-72 w-72 rounded-full bg-sky-300/20 blur-3xl" />
      </div>

      <div className="mx-auto grid min-h-screen lg:grid-cols-2">
        {/* LEFT SIDE: Clean White Form Card */}
        <section className="relative flex flex-col justify-between bg-[#F0FDF4] px-4 py-6 sm:px-8 sm:py-10 lg:px-12 xl:px-16">
          {/* Subtle decorative blobs behind the left card on desktop */}
          <div className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
            <div className="absolute -left-24 top-12 h-80 w-80 rounded-full bg-emerald-200/40 blur-3xl" />
            <div className="absolute bottom-8 right-6 h-72 w-72 rounded-full bg-sky-200/35 blur-3xl" />
          </div>

          {/* Mobile Brand Header */}
          <div className="relative flex items-center justify-between lg:hidden">
            <ZenBoardLogo variant="light" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/80 px-3 py-1 text-[11px] font-semibold text-[#064E3B] shadow-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Kanban Suite
            </span>
          </div>

          {/* Desktop subtle top brand link spacer */}
          <div className="relative hidden lg:flex lg:items-center lg:justify-between">
            <ZenBoardLogo variant="light" />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-white/80 px-3 py-1 text-xs font-medium text-[#064E3B] backdrop-blur-sm">
              <Sparkles size={13} className="text-[#10B981]" />
              Calm Kanban Flow
            </span>
          </div>

          {/* Form Card Surface */}
          <div className="relative my-6 flex flex-1 items-center justify-center sm:my-8">
            <div className="w-full max-w-[448px] rounded-[16px] border border-emerald-500/15 bg-[#FFFFFF] p-6 shadow-[0_20px_50px_-14px_rgba(6,78,59,0.12),0_4px_18px_-4px_rgba(15,23,42,0.05)] sm:p-8">
              {children}
            </div>
          </div>

          {/* Mobile compact showcase strip */}
          <div className="relative mt-2 rounded-[16px] bg-gradient-to-br from-[#064E3B] via-[#046C5E] to-[#0284C7] p-5 text-white shadow-lg lg:hidden">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-200">
              ZenBoard Workspace
            </p>
            <p className="mt-1 text-base font-bold leading-snug">{copy.headline}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-medium">
              <span className="rounded-full bg-white/15 px-2.5 py-1 text-emerald-100">Backlog</span>
              <ArrowRight size={12} className="text-sky-200" />
              <span className="rounded-full bg-sky-400/25 px-2.5 py-1 text-sky-100">In Progress</span>
              <ArrowRight size={12} className="text-emerald-200" />
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/25 px-2.5 py-1 text-emerald-100">
                <CheckCircle2 size={11} /> Completed
              </span>
            </div>
          </div>

          <p className="relative mt-5 hidden text-center text-xs text-slate-500 lg:block">
            Protected by enterprise-grade Supabase authentication
          </p>
        </section>

        {/* RIGHT SIDE: Visual Showcase Panel (#064E3B to #0284C7) */}
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-[#064E3B] via-[#065F5B] to-[#0284C7] px-10 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-14">
          {/* Subtle architectural dot-grid & decorative glow accents */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.14]"
            style={{
              backgroundImage: 'radial-gradient(rgba(255,255,255,0.75) 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
          />
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-[#0EA5E9]/30 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-28 -left-20 h-96 w-96 rounded-full bg-[#10B981]/25 blur-3xl" />

          {/* Top Logo & Badge */}
          <div className="relative flex items-center justify-between">
            <ZenBoardLogo variant="dark" />
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-[#34D399] shadow-[0_0_8px_#34D399]" />
              Visual Kanban OS
            </span>
          </div>

          {/* Center Headline + Floating Kanban Workflow Preview Card */}
          <div className="relative my-auto py-8">
            <div className="max-w-lg">
              <h1 className="text-[36px] font-bold leading-[1.16] tracking-tight text-white xl:text-[42px]">
                {copy.headline}
              </h1>
              <p className="mt-4 text-[15px] leading-relaxed text-emerald-50/85">
                {copy.subtext}
              </p>
            </div>

            {/* Sleek Floating Kanban Board Workflow Preview Card */}
            <div className="relative mt-9">
              {/* Decorative glow accents behind preview card */}
              <div className="pointer-events-none absolute -inset-3 rounded-3xl bg-gradient-to-r from-[#10B981]/35 via-[#14B8A6]/25 to-[#0EA5E9]/35 blur-2xl" />

              <div className="relative rounded-2xl border border-white/20 bg-[#042F2E]/55 p-4 shadow-[0_25px_60px_-15px_rgba(2,24,23,0.65)] backdrop-blur-xl xl:p-5">
                {/* Preview Card Header */}
                <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2.5">
                    <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-[#10B981] to-[#0EA5E9] text-white shadow-sm">
                      <Layers size={14} />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-white">Q4 Product Launch</p>
                      <p className="text-[10px] text-emerald-200/75">Live sprint board</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1.5">
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-[#064E3B] bg-emerald-400 text-[9px] font-bold text-[#064E3B]">
                        AK
                      </span>
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-[#064E3B] bg-sky-400 text-[9px] font-bold text-slate-950">
                        JL
                      </span>
                      <span className="grid h-6 w-6 place-items-center rounded-full border border-[#064E3B] bg-teal-300 text-[9px] font-bold text-[#064E3B]">
                        MR
                      </span>
                    </div>
                    <span className="rounded-full border border-emerald-400/30 bg-emerald-400/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                      On Track
                    </span>
                  </div>
                </div>

                {/* 3 Kanban Columns: Backlog, In Progress, Completed */}
                <div className="grid grid-cols-3 gap-2.5 xl:gap-3">
                  {/* Column 1: Backlog */}
                  <div className="rounded-xl border border-white/10 bg-white/[0.06] p-2.5">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-300" />
                        <span className="text-[11px] font-semibold text-white/90">Backlog</span>
                      </div>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold text-white/75">
                        2
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="rounded-lg border border-white/10 bg-white/95 p-2.5 text-[#0F172A] shadow-sm">
                        <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[9px] font-bold text-amber-700">
                          Design
                        </span>
                        <p className="mt-1.5 text-[11px] font-semibold leading-tight">
                          Token audit &amp; icons
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[9px] text-slate-400">
                          <span>ZB-14</span>
                          <span className="h-4 w-4 rounded-full bg-amber-100 text-center font-bold leading-4 text-amber-700">
                            A
                          </span>
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/10 bg-white/90 p-2.5 text-[#0F172A] shadow-sm">
                        <span className="inline-block rounded bg-violet-100 px-1.5 py-0.5 text-[9px] font-bold text-violet-700">
                          Research
                        </span>
                        <p className="mt-1.5 text-[11px] font-semibold leading-tight">
                          Sprint retro notes
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: In Progress (active moving card) */}
                  <div className="rounded-xl border border-sky-300/25 bg-sky-400/10 p-2.5">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#0EA5E9] shadow-[0_0_8px_#0EA5E9]" />
                        <span className="text-[11px] font-semibold text-white">In Progress</span>
                      </div>
                      <span className="rounded bg-sky-400/25 px-1.5 py-0.5 text-[10px] font-semibold text-sky-100">
                        2
                      </span>
                    </div>

                    <div className="space-y-2">
                      {/* Elevated active card */}
                      <div className="relative rounded-lg border border-sky-300/60 bg-white p-2.5 text-[#0F172A] shadow-[0_10px_22px_rgba(14,165,233,0.28)] ring-2 ring-[#0EA5E9]/20">
                        <div className="flex items-center justify-between">
                          <span className="inline-block rounded bg-sky-100 px-1.5 py-0.5 text-[9px] font-bold text-sky-700">
                            Sync API
                          </span>
                          <Clock3 size={11} className="text-[#0EA5E9]" />
                        </div>
                        <p className="mt-1.5 text-[11px] font-bold leading-tight">
                          Realtime card drag
                        </p>
                        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full w-3/4 rounded-full bg-gradient-to-r from-[#10B981] to-[#0EA5E9]" />
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/10 bg-white/90 p-2.5 text-[#0F172A] shadow-sm">
                        <span className="inline-block rounded bg-teal-100 px-1.5 py-0.5 text-[9px] font-bold text-teal-800">
                          UI Polish
                        </span>
                        <p className="mt-1.5 text-[11px] font-semibold leading-tight">
                          Keyboard shortcuts
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Column 3: Completed */}
                  <div className="rounded-xl border border-emerald-300/25 bg-emerald-400/10 p-2.5">
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-[#10B981] shadow-[0_0_8px_#10B981]" />
                        <span className="text-[11px] font-semibold text-white">Completed</span>
                      </div>
                      <span className="rounded bg-emerald-400/25 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-100">
                        3
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="rounded-lg border border-emerald-200 bg-white p-2.5 text-[#0F172A] shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            Shipped
                          </span>
                          <CheckCircle2 size={12} className="text-[#10B981]" />
                        </div>
                        <p className="mt-1.5 text-[11px] font-semibold leading-tight">
                          Auth &amp; role guards
                        </p>
                        <div className="mt-2 flex items-center justify-between text-[9px] text-emerald-600">
                          <span>Done</span>
                          <span>100%</span>
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/10 bg-white/90 p-2.5 text-[#0F172A] shadow-sm">
                        <div className="flex items-center justify-between">
                          <span className="inline-block rounded bg-emerald-50 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700">
                            Verified
                          </span>
                          <CheckCircle2 size={11} className="text-[#10B981]" />
                        </div>
                        <p className="mt-1.5 text-[11px] font-semibold leading-tight">
                          Board state store
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Workflow progression bar */}
                <div className="mt-3.5 flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.07] px-3 py-2 text-[11px]">
                  <span className="flex items-center gap-1.5 font-medium text-emerald-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                    2 cards moved forward today
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-sky-200">
                    Flow velocity +24% <ArrowRight size={12} />
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom footer */}
          <div className="relative flex items-center justify-between text-xs text-emerald-100/75">
            <span>© 2026 ZenBoard. Designed for focused teams.</span>
            <span className="font-medium text-sky-200/90">Emerald · Ocean Flow</span>
          </div>
        </section>
      </div>
    </main>
  )
}
