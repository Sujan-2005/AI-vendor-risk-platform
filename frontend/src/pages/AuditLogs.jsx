import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { History, ShieldAlert, Terminal } from 'lucide-react';

export const AuditLogs = () => {
  const { data: logs, isLoading, isError, error } = useQuery({
    queryKey: ['auditLogs'],
    queryFn: async () => {
      const res = await api.get('/dashboard/logs');
      return res.data.data;
    },
  });

  const getLogBadge = (action) => {
    if (action.includes('CREATE')) return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/45';
    if (action.includes('SUBMIT') || action.includes('CALCULATE') || action.includes('APPROVED')) return 'bg-amber-950/40 text-amber-400 border-amber-800/45';
    if (action.includes('DELETE') || action.includes('REJECTED')) return 'bg-rose-950/40 text-rose-400 border-rose-800/45';
    return 'bg-violet-950/40 text-violet-400 border-violet-800/45';
  };

  return (
    <Layout title="System Audit Logs">
      <div className="glass-panel p-6 rounded-2xl">
        <div className="flex items-center gap-2 mb-6">
          <Terminal className="h-5 w-5 text-primary" />
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Security Activity Trail</h4>
        </div>

        {isLoading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-semibold uppercase">Streaming secure audit trail...</p>
          </div>
        ) : isError ? (
          <div className="p-6 text-center text-rose-400">
            Failed to sync audit data: {error.message}
          </div>
        ) : logs?.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            <span>No activity logs captured in this workspace.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-bold bg-slate-950/20">
                  <th className="py-4 px-6">Timestamp</th>
                  <th className="py-4 px-6">User / Operator</th>
                  <th className="py-4 px-6">Action Event</th>
                  <th className="py-4 px-6">Scope Resource</th>
                  <th className="py-4 px-6">Origin IP</th>
                  <th className="py-4 px-6 text-right">Details Payload</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs text-slate-350">
                {logs.map((log) => (
                  <tr key={log._id} className="hover:bg-slate-800/10 transition">
                    <td className="py-4 px-6 text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 font-bold text-white">
                      {log.userId ? `${log.userId.firstName} ${log.userId.lastName}` : 'System'}
                      <span className="text-[9px] text-slate-500 block font-normal">{log.userId?.email || ''}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${getLogBadge(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-400">{log.resource}</td>
                    <td className="py-4 px-6 text-slate-450 font-mono text-[10px]">{log.ipAddress || '127.0.0.1'}</td>
                    <td className="py-4 px-6 text-right font-mono text-[10px] text-slate-500 truncate max-w-xs" title={JSON.stringify(log.details)}>
                      {JSON.stringify(log.details)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Layout>
  );
};
export default AuditLogs;
