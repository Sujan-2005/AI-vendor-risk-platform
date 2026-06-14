import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { 
  Building, 
  ShieldAlert, 
  Send,
  CheckCircle,
  FileCheck,
  User,
  Plus,
  AlertTriangle,
  FolderOpen
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';

export const VendorDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { socket, joinVendorCollaboration, leaveVendorCollaboration, reportTypingActivity } = useSocket();

  // Questionnaire fill out local state: { [qId]: answerText }
  const [answers, setAnswers] = useState({});
  const [typingUser, setTypingUser] = useState(null);
  const [typingMessage, setTypingMessage] = useState('');

  // 1. Fetch Vendor
  const { data: vendor, isLoading: isVendorLoading } = useQuery({
    queryKey: ['vendor', id],
    queryFn: async () => {
      const res = await api.get(`/vendor/${id}`);
      return res.data.data;
    },
  });

  // 2. Fetch Vendor's Documents
  const { data: documents, isLoading: isDocsLoading } = useQuery({
    queryKey: ['documents', id],
    queryFn: async () => {
      const res = await api.get(`/document?vendorId=${id}`);
      return res.data.data;
    },
  });

  // Recalculate Risk Engine Mutation
  const calculateMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post(`/risk/calculate/${id}`);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      alert('Risk Index score updated successfully!');
    },
  });

  // Submit Questionnaire Answers
  const submitAnswersMutation = useMutation({
    mutationFn: async ({ qid, answersData }) => {
      const res = await api.post(`/vendor/${id}/questionnaire/${qid}/submit`, { answers: answersData });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor', id] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      alert('Questionnaire answers saved!');
      setAnswers({});
    },
  });

  // Submit Vendor to Review Approval
  const submitApprovalMutation = useMutation({
    mutationFn: async () => {
      const res = await api.post('/approval/submit', { vendorId: id, comments: 'Initiating final verification review.' });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendor', id] });
      alert('Submitted for administrator approval!');
    },
  });

  // Socket: join collaborative room
  useEffect(() => {
    joinVendorCollaboration(id);

    if (socket) {
      socket.on('colleague_typing_activity', (data) => {
        setTypingUser(data.userId);
        setTypingMessage(`A colleague is currently ${data.activity.replace('_', ' ')}`);
        
        // Clear message after 3 seconds
        setTimeout(() => {
          setTypingUser(null);
          setTypingMessage('');
        }, 4000);
      });
    }

    return () => {
      leaveVendorCollaboration(id);
      if (socket) {
        socket.off('colleague_typing_activity');
      }
    };
  }, [id, socket]);

  const handleAnswerChange = (qId, value) => {
    setAnswers(prev => ({ ...prev, [qId]: value }));
    reportTypingActivity(id, 'editing_questionnaire');
  };

  const getRiskColor = (score) => {
    if (score >= 85) return 'text-purple-400';
    if (score >= 65) return 'text-rose-400';
    if (score >= 35) return 'text-amber-400';
    return 'text-emerald-400';
  };

  if (isVendorLoading || isDocsLoading) {
    return (
      <Layout title="Vendor Details">
        <div className="py-20 text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
          <p className="text-xs text-slate-400 font-semibold uppercase">Synchronizing assessment logs...</p>
        </div>
      </Layout>
    );
  }

  const activeQuestionnaire = vendor.questionnaires?.[vendor.questionnaires.length - 1];

  return (
    <Layout title={`${vendor.name} Risk Profile`}>
      {/* Collaboration notification banner */}
      {typingUser && (
        <div className="mb-6 px-4 py-2 bg-primary/10 border border-primary/30 rounded-xl text-xs text-primary flex items-center gap-2 animate-pulse">
          <User className="h-4 w-4" />
          <span>{typingMessage}</span>
        </div>
      )}

      {/* Main Metadata Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Posture Score Gauge */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-1 flex flex-col justify-between items-center text-center">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Overall Security Index</h4>
            <div className="relative h-48 w-48 mt-6 flex items-center justify-center">
              {/* Simple Recharts Gauge */}
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={[
                      { value: vendor.riskScore },
                      { value: 100 - vendor.riskScore }
                    ]}
                    cx="50%"
                    cy="50%"
                    startAngle={180}
                    endAngle={0}
                    innerRadius={65}
                    outerRadius={80}
                    dataKey="value"
                  >
                    <Cell fill={vendor.riskScore >= 65 ? '#EF4444' : vendor.riskScore >= 35 ? '#F59E0B' : '#10B981'} />
                    <Cell fill="#1F2937" />
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center">
                <span className={`text-4xl font-extrabold ${getRiskColor(vendor.riskScore)}`}>
                  {vendor.riskScore}
                </span>
                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">
                  {vendor.riskTier} Risk
                </span>
              </div>
            </div>
          </div>

          <div className="w-full mt-6 space-y-3">
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Industry Sector</span>
              <span className="font-bold text-white">{vendor.industry}</span>
            </div>
            <div className="flex justify-between items-center text-xs">
              <span className="text-slate-400">Onboarding Status</span>
              <span className="font-bold text-white capitalize">{vendor.status.replace('_', ' ')}</span>
            </div>

            {user && ['Admin', 'RiskAssessor'].includes(user.role) && (
              <div className="flex gap-2 pt-4 w-full">
                <button
                  onClick={() => calculateMutation.mutate()}
                  className="flex-1 py-2.5 bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition"
                >
                  Recalculate Score
                </button>
                {vendor.status === 'under_review' && (
                  <button
                    onClick={() => submitApprovalMutation.mutate()}
                    className="flex-1 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-semibold rounded-xl transition"
                  >
                    Submit for Approval
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Questionnaires Section */}
        <div className="glass-panel p-6 rounded-2xl lg:col-span-2 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Security Assessment Questionnaire</h4>
            
            {!activeQuestionnaire ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                No questionnaires launched yet.
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between p-3.5 bg-slate-900/40 rounded-xl border border-slate-800 mb-6">
                  <div>
                    <h5 className="font-bold text-xs text-white">{activeQuestionnaire.title}</h5>
                    <span className="text-[10px] text-slate-500 font-medium mt-0.5 block">
                      Status: <span className="uppercase font-semibold">{activeQuestionnaire.status}</span>
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-lg font-bold text-emerald-400">{activeQuestionnaire.score}%</span>
                    <span className="text-[9px] text-slate-500 block">Compliance Rating</span>
                  </div>
                </div>

                <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2">
                  {activeQuestionnaire.questions.map((q) => (
                    <div key={q._id} className="p-3 bg-slate-900/20 rounded-xl border border-slate-800/40 space-y-2">
                      <p className="text-xs font-semibold text-slate-200">{q.question}</p>
                      
                      {activeQuestionnaire.status === 'sent' ? (
                        <textarea
                          rows={2}
                          value={answers[q._id] || q.answer}
                          onChange={(e) => handleAnswerChange(q._id, e.target.value)}
                          placeholder="Provide your compliance answer..."
                          className="w-full p-2.5 rounded-lg bg-slate-950/40 border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-primary transition"
                        />
                      ) : (
                        <div className="p-2.5 rounded-lg bg-slate-950/20 border border-slate-850 text-xs text-slate-400 leading-relaxed italic">
                          {q.answer || '(No response provided)'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {activeQuestionnaire?.status === 'sent' && (
            <div className="flex justify-end pt-6 mt-6 border-t border-slate-800/40">
              <button
                onClick={() => submitAnswersMutation.mutate({ qid: activeQuestionnaire._id, answersData: answers })}
                disabled={submitAnswersMutation.isPending}
                className="flex items-center gap-2 px-4 py-2.5 bg-success hover:bg-success-hover text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-success/20"
              >
                <CheckCircle className="h-4 w-4" />
                <span>Submit Answers</span>
              </button>
            </div>
          )}
        </div>

      </div>

      {/* Uploaded Documents List */}
      <div className="glass-panel p-6 rounded-2xl mt-8">
        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6">Uploaded Contracts & Certs</h4>
        
        {documents?.length === 0 ? (
          <div className="py-12 text-center text-slate-500 text-xs">
            <FolderOpen className="h-8 w-8 mx-auto text-slate-700 mb-2" />
            <span>No documents uploaded for this vendor.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {documents?.map((doc) => (
              <div key={doc._id} className="p-4 bg-slate-900/30 rounded-xl border border-slate-800 hover:border-slate-750 transition flex flex-col justify-between min-h-[160px]">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-950/40 text-indigo-400 border border-indigo-900/40 font-bold tracking-wider uppercase">
                      {doc.category}
                    </span>
                    <h5 className="font-bold text-xs text-white mt-2.5 truncate max-w-[180px]">{doc.fileName}</h5>
                  </div>
                  <span className={`text-[10px] font-bold ${doc.status === 'analyzed' ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {doc.status.toUpperCase()}
                  </span>
                </div>
                
                <p className="text-[11px] text-slate-400 mt-3 line-clamp-2">
                  {doc.aiAnalysis?.summary || 'Processing AI contract clauses and summaries...'}
                </p>

                <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-800/40 text-[10px] text-slate-500">
                  <span>Rating: <strong className="text-slate-350">{doc.aiAnalysis?.riskRating || 'N/A'}</strong></span>
                  <span className="hover:underline text-primary cursor-pointer" onClick={() => navigate('/documents')}>
                    Open in Workspace
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
};
