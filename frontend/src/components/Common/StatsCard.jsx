const StatsCard = ({ title, value, subtitle, icon: Icon, color = 'primary' }) => {
  const colorClasses = {
    primary: 'bg-gradient-to-br from-cyber-accent/20 to-cyber-accent-dim/20 text-cyber-accent border-cyber-accent/30',
    green: 'bg-gradient-to-br from-green-500/20 to-emerald-500/20 text-green-400 border-green-500/30',
    purple: 'bg-gradient-to-br from-purple-500/20 to-violet-500/20 text-purple-400 border-purple-500/30',
    orange: 'bg-gradient-to-br from-orange-500/20 to-amber-500/20 text-orange-400 border-orange-500/30',
  };

  return (
    <div className="glass rounded-2xl p-6 border border-cyber-border/50 hover:border-cyber-accent/30 transition-all duration-300 transform hover:scale-105 group">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="label text-cyber-text-dim mb-2">{title}</p>
          <p className="text-3xl font-bold font-mono text-cyber-text mb-2 group-hover:text-cyber-accent transition-colors break-words">{value}</p>
          {subtitle && (
            <p className="text-xs font-mono text-cyber-text-dim">{subtitle}</p>
          )}
        </div>
        {Icon && (
          <div className={`flex-shrink-0 p-3 rounded-xl border ${colorClasses[color]} backdrop-blur-sm`}>
            <Icon className="text-xl" />
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsCard;
