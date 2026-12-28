const VARIANTS = {
  primary: 'flex w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-[var(--theme-primary)] font-bold text-white transition hover:bg-[var(--theme-primary-hover)] active:scale-[0.99]',
  social: 'flex cursor-pointer items-center justify-center gap-2.5 rounded-[10px] border-[1.5px] border-[var(--theme-border)] bg-[var(--theme-surface)] font-semibold text-[var(--theme-text-strong)] transition hover:bg-[var(--theme-surface-muted)]',
};

const SIZES = {
  primary: {
    sm: 'p-2.5 text-sm',
    md: 'p-3.5 text-[15.5px]',
    lg: 'px-5 py-4 text-base',
  },
  social: {
    sm: 'p-2.5 text-xs',
    md: 'p-3 text-sm',
    lg: 'px-4 py-3 text-base',
  },
};

export default function Button({
  variant = 'primary',
  size = 'md',
  type = 'button',
  className = '',
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      className={`${VARIANTS[variant]} ${SIZES[variant][size]} ${className}`.trim()}
    />
  );
}
