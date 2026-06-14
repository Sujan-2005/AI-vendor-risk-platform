import React from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';

export const MetricCard = ({ title, value, icon: Icon, description, trend, trendType = 'up', color = 'primary' }) => {
  const getColorClasses = (col) => {
    switch (col) {
      case 'success': return 'text-emerald-400 bg-emerald-950/30 border-emerald-850';
      case 'warning': return 'text-amber-400 bg-amber-950/30 border-amber-850';
      case 'danger': return 'text-rose-400 bg-rose-950/30 border-rose-850';
      default: return 'text-violet-400 bg-violet-950/30 border-violet-850';
    }
  };

  return (
    <div className="glass-panel glass-panel-hover p-6 rounded-2xl flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="text-3xl font-bold text-white mt-2 tracking-tight">{value}</h3>
        </div>
        <div className={`h-11 w-11 rounded-xl flex items-center justify-center border ${getColorClasses(color)}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-800/40">
        <span className="text-xs text-slate-400 font-medium truncate">{description}</span>
        {trend && (
          <span className={`flex items-center gap-0.5 text-xs font-bold ${
            trendType === 'up' ? 'text-emerald-400' : 'text-rose-400'
          }`}>
            {trend}
            {trendType === 'up' ? (
              <ArrowUpRight className="h-3.5 w-3.5" />
            ) : (
              <ArrowDownRight className="h-3.5 w-3.5" />
            )}
          </span>
        )}
      </div>
    </div>
  );
};
