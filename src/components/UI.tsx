import type { ReactNode } from 'react'
import { LoaderCircle } from 'lucide-react'
import { Brand } from './Brand'

export function PageLoader() {
  return (
    <div className="grid min-h-screen place-items-center bg-[#F0FDF4]">
      <div className="flex items-center gap-3 text-sm font-medium text-[#064E3B]">
        <LoaderCircle className="animate-spin text-[#10B981]" size={20} />
        Checking your workspace...
      </div>
    </div>
  )
}

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="min-h-screen bg-[#faf9ff]">
      <div className="mx-auto grid min-h-screen max-w-[1440px] lg:grid-cols-[1fr_0.92fr]">
        <section className="relative hidden overflow-hidden bg-brand-700 px-12 py-10 text-white lg:flex lg:flex-col lg:justify-between xl:px-20">
          <div className="absolute -right-36 -top-32 h-[440px] w-[440px] rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-8 h-[290px] w-[290px] rounded-full border border-white/10" />
          <div className="absolute -bottom-48 -left-32 h-[480px] w-[480px] rounded-full bg-white/[0.05]" />
          <div className="relative"><Brand compact /></div>
          <div className="relative max-w-xl pb-8">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-violet-200">A calmer way to work</p>
            <h1 className="text-5xl font-semibold leading-[1.13] tracking-tight xl:text-[58px]">
              Make space for <span className="text-violet-200">great work.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg leading-8 text-violet-100/90">
              Bring your team’s plans, priorities, and progress into one beautifully simple workspace.
            </p>
            <div className="mt-12 flex items-center gap-3">
              <div className="flex -space-x-2">
                {['JD', 'AK', 'ML'].map((initials, index) => (
                  <span key={initials} className={`grid h-9 w-9 place-items-center rounded-full border-2 border-brand-700 text-[10px] font-bold text-white ${['bg-rose-400', 'bg-amber-400', 'bg-sky-400'][index]}`}>
                    {initials}
                  </span>
                ))}
              </div>
              <span className="text-sm text-violet-100">Made for teams that love momentum</span>
            </div>
          </div>
          <p className="relative text-xs text-violet-200/75">© 2025 TaskFlow Studio. Built for better work.</p>
        </section>
        <section className="flex min-h-screen flex-col px-5 py-7 sm:px-10 lg:px-14 xl:px-20">
          <div className="lg:hidden"><Brand /></div>
          <div className="flex flex-1 items-center justify-center py-10">
            <div className="w-full max-w-[430px]">{children}</div>
          </div>
          <p className="text-center text-xs text-slate-400">Thoughtful work starts here.</p>
        </section>
      </div>
    </main>
  )
}

export function Alert({ children, tone = 'error' }: { children: ReactNode; tone?: 'error' | 'success' }) {
  return (
    <div role="status" className={`rounded-xl border px-4 py-3 text-sm ${tone === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700' : 'border-emerald-200 bg-emerald-50 text-emerald-700'}`}>
      {children}
    </div>
  )
}
