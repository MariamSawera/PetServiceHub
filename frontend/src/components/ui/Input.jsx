const VARIANTS = {
  default: 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-500',
  auth: 'box-border w-full rounded-[10px] border-[1.5px] border-[var(--theme-border)] bg-[var(--theme-surface)] px-[42px] py-3 text-[14.5px] text-[var(--theme-text)] outline-none transition focus:border-[var(--theme-primary)] focus:ring-[3px] focus:ring-[var(--theme-primary)]/15',
  authPassword: 'box-border w-full rounded-[10px] border-[1.5px] border-[var(--theme-border)] bg-[var(--theme-surface)] pl-[42px] pr-14 py-3 text-[14.5px] text-[var(--theme-text)] outline-none transition focus:border-[var(--theme-primary)] focus:ring-[3px] focus:ring-[var(--theme-primary)]/15',
  contact: 'mt-2 block w-full rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-normal text-slate-800 outline-none transition-colors placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100',
  booking: 'mt-2 w-full rounded-lg border border-slate-200 px-3 py-3 font-normal outline-none focus:border-teal-500',
  petProfile: 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-400 focus:ring-4 focus:ring-teal-100',
  vaccination: 'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-brand-500 focus:ring-4 focus:ring-brand-100',
  profile: 'w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-teal-100',
};

export default function Input({ variant = 'default', className = '', ...props }) {
  return <input {...props} className={`${VARIANTS[variant]} ${className}`.trim()} />;
}
