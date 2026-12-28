const VARIANTS = {
  line: 'h-4 rounded',
  heading: 'h-6 rounded-md',
  avatar: 'rounded-full',
  panel: 'rounded-2xl',
};

export default function LoadingSkeleton({
  variant = 'line',
  label = 'Loading',
  className = '',
  ...props
}) {
  return (
    <div
      {...props}
      role="status"
      aria-label={label}
      aria-busy="true"
      className={`animate-pulse bg-slate-200 ${VARIANTS[variant]} ${className}`.trim()}
    />
  );
}
