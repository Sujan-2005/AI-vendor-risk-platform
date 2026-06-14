import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  ClipboardCheck, 
  UserCheck, 
  Check, 
  X, 
  MessageSquare, 
  FileText,
  Building
} from 'lucide-react';
import Dialog from '@mui/material/Dialog';

export const Approvals = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const [openDialog, setOpenDialog] = useState(false);
  const [activeWorkflow, setActiveWorkflow] = useState(null);
  const [comments, setComments] = useState('');
  const [actionType, setActionType] = useState('approve'); // approve or reject

  // Fetch workflows
  const { data: workflows, isLoading, isError, error } = useQuery({
    queryKey: ['workflows'],
    queryFn: async () => {
      const res = await api.get('/approval');
      return res.data.data;
    },
    refetchInterval: 10000,
  });

  // Action Mutation
  const actionMutation = useMutation({
    mutationFn: async ({ id, type, commentData }) => {
      const endpoint = `/approval/${id}/${type}`;
      const res = await api.post(endpoint, { comments: commentData });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workflows'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      setOpenDialog(false);
      setComments('');
      setActiveWorkflow(null);
      alert(`Workflow request successfully ${actionType}d.`);
    },
    onError: (err) => {
      alert(err.response?.data?.message || 'Action failed.');
    }
  });

  const triggerAction = (wf, type) => {
    setActiveWorkflow(wf);
    setActionType(type);
    setOpenDialog(true);
  };

  const handleConfirmAction = (e) => {
    e.preventDefault();
    if (!activeWorkflow) return;
    actionMutation.mutate({
      id: activeWorkflow._id,
      type: actionType,
      commentData: comments,
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'approved': return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40';
      case 'rejected': return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      default: return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
    }
  };

  return (
    <Layout title="Workflow Approvals">
      <div className="glass-panel p-6 rounded-2xl">
        <div className="flex items-center gap-2 mb-6">
          <ClipboardCheck className="h-5 w-5 text-primary" />
          <h4 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Review Request Pipeline</h4>
        </div>

        {isLoading ? (
          <div className="py-16 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
            <p className="text-xs text-slate-500 font-semibold uppercase">Connecting Pipeline queue...</p>
          </div>
        ) : isError ? (
          <div className="p-6 text-center text-rose-400">
            Failed to fetch workflows: {error.message}
          </div>
        ) : workflows?.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            <Building className="h-8 w-8 mx-auto text-slate-700 mb-2" />
            <span>No workflow requests filed.</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-bold bg-slate-950/20">
                  <th className="py-4 px-6">Vendor Name</th>
                  <th className="py-4 px-6">Risk Score</th>
                  <th className="py-4 px-6">Submitted By</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6">Filed Date</th>
                  <th className="py-4 px-6 text-right">Decisions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs text-slate-350">
                {workflows.map((wf) => (
                  <tr key={wf._id} className="hover:bg-slate-800/10 transition">
                    <td className="py-4 px-6 font-bold text-white">
                      {wf.vendorId?.name || 'Deleted Vendor'}
                    </td>
                    <td className="py-4 px-6 font-semibold">
                      {wf.vendorId?.riskScore || 0} / 100 ({wf.vendorId?.riskTier || 'Low'})
                    </td>
                    <td className="py-4 px-6">
                      <span className="font-medium">{wf.submittedBy?.firstName} {wf.submittedBy?.lastName}</span>
                      <span className="text-[9px] text-slate-500 block font-semibold">{wf.submittedBy?.email}</span>
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase ${getStatusBadge(wf.status)}`}>
                        {wf.status}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-slate-500">
                      {new Date(wf.createdAt).toLocaleString()}
                    </td>
                    <td className="py-4 px-6 text-right">
                      {wf.status === 'pending' && user && user.role === 'Admin' ? (
                        <div className="flex gap-2 justify-end">
                          <button
                            onClick={() => triggerAction(wf, 'approve')}
                            className="p-2 bg-emerald-950/20 border border-emerald-900/40 text-emerald-400 hover:bg-emerald-900/40 hover:text-white rounded-lg transition"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => triggerAction(wf, 'reject')}
                            className="p-2 bg-rose-950/20 border border-rose-900/40 text-rose-400 hover:bg-rose-900/40 hover:text-white rounded-lg transition"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 italic">
                          {wf.status === 'pending' ? 'Requires Admin role' : 'Evaluation Finished'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Approve/Reject Confirmation Modal */}
      <Dialog
        open={openDialog}
        onClose={() => setOpenDialog(false)}
        PaperProps={{
          style: {
            backgroundColor: '#0F172A',
            border: '1px solid rgba(139, 92, 246, 0.2)',
            borderRadius: '24px',
            padding: '16px',
            color: '#ffffff',
            maxWidth: '450px',
            width: '100%',
          }
        }}
      >
        <div className="p-4">
          <h3 className="text-lg font-bold text-white mb-6 capitalize">{actionType} Workflow Request</h3>
          <form onSubmit={handleConfirmAction} className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Review Comments {actionType === 'reject' && '(Required)'}
              </label>
              <textarea
                required={actionType === 'reject'}
                rows={4}
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                placeholder={actionType === 'approve' ? 'Comments or notes on approval (optional)...' : 'State the reason for rejection (required)...'}
                className="w-full p-3.5 rounded-xl bg-slate-900/70 border border-slate-800 text-xs text-white focus:outline-none focus:border-primary transition"
              />
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button
                type="button"
                onClick={() => setOpenDialog(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-xs font-semibold text-slate-400 border border-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionMutation.isPending}
                className={`px-5 py-2.5 rounded-xl text-xs font-semibold text-white transition ${
                  actionType === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20' : 'bg-rose-650 hover:bg-rose-700 shadow-rose-600/20'
                }`}
              >
                {actionMutation.isPending ? 'Processing...' : `Confirm ${actionType}`}
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    </Layout>
  );
};
