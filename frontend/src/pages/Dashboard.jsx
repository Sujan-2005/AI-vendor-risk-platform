import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { MetricCard } from '../components/MetricCard.jsx';
import { 
  Users, 
  ShieldAlert, 
  ClipboardCopy, 
  FileCheck,
  TrendingUp,
  Activity,
  UserCheck
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  Legend, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid 
} from 'recharts';

export const Dashboard = () => {
  // Fetch stats using React Query
  const { data: statsData, isLoading, isError, error } = useQuery({
    queryKey: ['dashboardStats'],
    queryFn: async () => {
      const res = await api.get('/dashboard/stats');
      return res.data.data;
    },
    refetchInterval: 10000, // Refresh dashboard stats every 10s via sockets/polling fallback
  });

  if (isLoading) {
    return (
      <Layout title="Dashboard Summary">
        <div className="flex h-[60vh] items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary" />
            <p className="text-xs text-slate-400 font-semibold uppercase">Syncing risk posture metrics...</p>
          </div>
        </div>
      </Layout>
    );
  }

  if (isError) {
    return (
      <Layout title="Dashboard Summary">
        <div className="p-6 rounded-2xl bg-danger/10 border border-danger/30 text-rose-350">
          <h4 className="font-bold text-sm">Failed to synchronize metrics</h4>
          <p className="text-xs mt-1">{error.message || 'Check connection to the backend.'}</p>
        </div>
      </Layout>
    );
  }

  const { metrics, distributions, recentActivities } = statsData;

  // Pie colors matching our design (Green: Low, Orange: Medium, Red: High, Purple: Critical)
  const RISK_COLORS = {
    Low: '#10B981',
    Medium: '#F59E0B',
    High: '#EF4444',
    Critical: '#8B5CF6',
  };

  const getLogBadge = (action) => {
    if (action.includes('CREATE')) return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/35';
    if (action.includes('SUBMIT') || action.includes('CALCULATE')) return 'bg-amber-950/40 text-amber-400 border-amber-800/35';
    if (action.includes('DELETE')) return 'bg-rose-950/40 text-rose-400 border-rose-800/35';
    return 'bg-violet-950/40 text-violet-400 border-violet-800/35';
  };

  return (
    <Layout title="Vendor Risk Dashboard">
      {/* Dynamic Metric Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Onboarded Vendors"
          value={metrics.totalVendors}
          icon={Users}
          description="Total monitored organizations"
          trend={`${metrics.activeVendors} Active`}
          trendType="up"
          color="primary"
        />
        <MetricCard
          title="Average Risk Score"
          value={`${metrics.averageRiskScore}/100`}
          icon={ShieldAlert}
          description="Global compliance metric"
          trend={metrics.averageRiskScore > 50 ? 'Needs Attention' : 'Healthy State'}
          trendType={metrics.averageRiskScore > 50 ? 'down' : 'up'}
          color={metrics.averageRiskScore > 65 ? 'danger' : metrics.averageRiskScore > 35 ? 'warning' : 'success'}
        />
        <MetricCard
          title="Review Workflows"
          value={metrics.pendingApprovals}
          icon={ClipboardCopy}
          description="Awaiting administrator review"
          trend="Approval queue"
          trendType="up"
          color="warning"
        />
        <MetricCard
          title="Analyzed Contracts"
          value={metrics.totalDocuments}
          icon={FileCheck}
          description="Indexed via AI OCR & Vector RAG"
          trend="Processed files"
          trendType="up"
          color="success"
        />
      </div>

      {/* Analytics Visualizers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-8">
        {/* Risk Distribution Chart */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-1 flex flex-col justify-between min-h-[350px]">
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-4">Risk Profile Distribution</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={distributions.riskTiers}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {distributions.riskTiers.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={RISK_COLORS[entry.name] || '#8B5CF6'} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }} 
                  itemStyle={{ color: '#F9FAFB' }}
                />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Industry Breakdowns */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col justify-between min-h-[350px]">
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider mb-4">Vendors by Industry Vertical</h4>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distributions.industries} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#111827', borderColor: 'rgba(255,255,255,0.08)', borderRadius: '12px' }} 
                  itemStyle={{ color: '#F9FAFB' }}
                />
                <Bar dataKey="value" fill="#8B5CF6" radius={[4, 4, 0, 0]}>
                  {distributions.industries.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill="#8B5CF6" opacity={0.85} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Recent Activity Table */}
      <div className="glass-panel p-6 rounded-2xl mt-8">
        <div className="flex items-center gap-2 mb-6">
          <Activity className="h-5 w-5 text-primary" />
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Recent Operational Activities</h4>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-bold">
                <th className="py-3 px-4">Operator</th>
                <th className="py-3 px-4">Action Event</th>
                <th className="py-3 px-4">Affected Resource</th>
                <th className="py-3 px-4">Details</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/40 text-xs text-slate-300">
              {recentActivities.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    No logs recorded in this workspace.
                  </td>
                </tr>
              ) : (
                recentActivities.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/20 transition">
                    <td className="py-3.5 px-4 font-semibold text-slate-200">{log.user}</td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getLogBadge(log.action)}`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">{log.resource}</td>
                    <td className="py-3.5 px-4 max-w-xs truncate" title={JSON.stringify(log.details)}>
                      {typeof log.details === 'object' ? JSON.stringify(log.details) : log.details}
                    </td>
                    <td className="py-3.5 px-4 text-right text-slate-500">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
};
