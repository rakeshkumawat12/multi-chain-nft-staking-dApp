const Button = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon: Icon,
  ...props
}) => {
  const baseClasses =
    'font-bold font-mono uppercase tracking-wide rounded-xl transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-40 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95';

  const variantClasses = {
    primary:
      'bg-gradient-to-r from-cyber-accent to-cyber-accent-dim text-cyber-bg shadow-lg shadow-cyber-accent/20 hover:shadow-cyber-accent/40 border border-cyber-accent/30',
    secondary:
      'bg-cyber-surface text-cyber-text border border-cyber-border hover:border-cyber-accent/50 hover:bg-cyber-surface/80',
    success:
      'bg-gradient-to-r from-green-500 to-emerald-500 text-cyber-bg shadow-lg shadow-green-500/20 hover:shadow-green-500/40 border border-green-400/30',
    danger:
      'bg-gradient-to-r from-red-500 to-rose-500 text-white shadow-lg shadow-red-500/20 hover:shadow-red-500/40 border border-red-400/30',
    outline:
      'border-2 border-cyber-accent text-cyber-accent hover:bg-cyber-accent/10 hover:shadow-lg hover:shadow-cyber-accent/20',
  };

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-6 py-3 text-sm',
    lg: 'px-8 py-4 text-base',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={`
        ${baseClasses}
        ${variantClasses[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? 'w-full' : ''}
      `}
      {...props}
    >
      {loading ? (
        <>
          <div className="w-5 h-5 border-3 border-current border-t-transparent rounded-full animate-spin" />
          <span>Processing</span>
        </>
      ) : (
        <>
          {Icon && <Icon className="text-base" />}
          {children}
        </>
      )}
    </button>
  );
};

export default Button;
