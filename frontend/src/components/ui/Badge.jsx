const VARIANTS = {
  custom: '',
  slate: 'bg-slate-100 text-slate-600',
  amber: 'bg-amber-50 text-amber-700',
  sky: 'bg-sky-50 text-sky-700',
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  teal: 'bg-teal-50 text-teal-700',
  red: 'bg-red-50 text-red-700',
  orange: 'bg-orange-50 text-orange-700',
  warningToken: 'bg-warning-soft text-warning',
  dangerToken: 'bg-danger-soft text-danger',
};

const SIZES = {
  sm: 'px-2.5 py-1 text-xs',
  md: 'px-3 py-1 text-xs',
};

const WEIGHTS = {
  semibold: 'font-semibold',
  bold: 'font-bold',
};

export default function Badge({
  variant = 'slate',
  size = 'sm',
  weight = 'bold',
  className = '',
  children,
  ...props
}) {
  return (
    <span
      {...props}
      className={`rounded-full ${SIZES[size]} ${WEIGHTS[weight]} ${VARIANTS[variant]} ${className}`.trim()}
    >
      {children}
    </span>
  );
}
