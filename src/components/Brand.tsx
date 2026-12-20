import { Layers2 } from 'lucide-react'

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-700 text-white shadow-lg shadow-brand-700/20">
        <Layers2 size={21} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className="text-[17px] font-bold tracking-tight text-ink">
          TaskFlow <span className="text-brand-700">Studio</span>
        </span>
      )}
    </div>
  )
}
