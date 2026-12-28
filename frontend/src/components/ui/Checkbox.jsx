const VARIANTS = {
  default: 'h-4 w-4 cursor-pointer rounded border border-slate-300 text-teal-600 focus:ring-teal-500',
  auth: 'h-[17px] w-[17px] shrink-0 cursor-pointer appearance-none rounded border border-[var(--theme-border)] bg-[var(--theme-surface)] checked:border-[var(--theme-primary)] checked:bg-[var(--theme-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)]/20',
};

export default function Checkbox({ variant = 'default', className = '', ...props }) {
  return <input {...props} type="checkbox" className={`${VARIANTS[variant]} ${className}`.trim()} />;
}
