import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  FileText, 
  Upload, 
  Search, 
  MessageSquare,
  Send,
  Sparkles,
  CheckCircle,
  AlertTriangle,
  FolderOpen,
  Info,
  ChevronRight,
  ShieldCheck
} from 'lucide-react';

export const Documents = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const [selectedVendorId, setSelectedVendorId] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('MSA');
  const [file, setFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(false);

  // Detail viewer state
  const [activeDoc, setActiveDoc] = useState(null);

  // RAG Chat States
  const [chatVendorId, setChatVendorId] = useState('');
  const [chatQuery, setChatQuery] = useState('');
  const [chatAnswer, setChatAnswer] = useState('');
  const [chatSources, setChatSources] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);

  // Fetch Vendors
  const { data: vendors } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const res = await api.get('/vendor');
      return res.data.data;
    },
  });

  // Fetch Documents
  const { data: documents, isLoading } = useQuery({
    queryKey: ['documents'],
    queryFn: async () => {
      const res = await api.get('/document');
      return res.data.data;
    },
    refetchInterval: 8000, // Refresh doc statuses during uploads
  });

  // Upload Mutation
  const uploadMutation = useMutation({
    mutationFn: async (formData) => {
      const res = await api.post('/document/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['documents'] });
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      setFile(null);
      setUploadProgress(false);
      alert('Document uploaded and AI pipeline complete.');
    },
    onError: (err) => {
      setUploadProgress(false);
      alert(err.response?.data?.message || 'Upload failed.');
    }
  });

  // Chat RAG Mutation
  const chatMutation = useMutation({
    mutationFn: async ({ queryText, vendorId }) => {
      const res = await api.post('/document/query', { queryText, vendorId });
      return res.data;
    },
    onSuccess: (data) => {
      setChatAnswer(data.answer);
      setChatSources(data.sources || []);
      setChatLoading(false);
    },
    onError: (err) => {
      setChatLoading(false);
      setChatAnswer(`Failed to query RAG: ${err.message}`);
    }
  });

  const handleUpload = (e) => {
    e.preventDefault();
    if (!file || !selectedVendorId) return;

    setUploadProgress(true);
    const formData = new FormData();
    formData.append('file', file);
    formData.append('vendorId', selectedVendorId);
    formData.append('category', selectedCategory);

    uploadMutation.mutate(formData);
  };

  const handleRAGQuery = (e) => {
    e.preventDefault();
    if (!chatQuery || !chatVendorId) return;
    setChatLoading(true);
    setChatAnswer('');
    setChatSources([]);
    chatMutation.mutate({ queryText: chatQuery, vendorId: chatVendorId });
  };

  return (
    <Layout title="Document AI & Vector Workspace">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Upload & Chat Control Column */}
        <div className="lg:col-span-1 space-y-6">
          {/* File Upload Form */}
          {user && ['Admin', 'RiskAssessor'].includes(user.role) && (
            <div className="glass-panel p-6 rounded-2xl">
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-4">Ingest Contract File</h4>
              <form onSubmit={handleUpload} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Target Vendor</label>
                  <select
                    required
                    value={selectedVendorId}
                    onChange={(e) => setSelectedVendorId(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-350 focus:outline-none focus:border-primary transition cursor-pointer"
                  >
                    <option value="">Select associated vendor...</option>
                    {vendors?.map(v => (
                      <option key={v._id} value={v._id}>{v.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Document Category</label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-355 focus:outline-none focus:border-primary transition cursor-pointer"
                  >
                    <option value="MSA">Master Services Agreement (MSA)</option>
                    <option value="SLA">Service Level Agreement (SLA)</option>
                    <option value="NDA">Non-Disclosure Agreement (NDA)</option>
                    <option value="SOC2">SOC 2 Report</option>
                    <option value="ISO27001">ISO 27001 Certificate</option>
                    <option value="Insurance">Insurance Policies</option>
                    <option value="Other">Other Certificate</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Upload PDF/Image</label>
                  <div className="border border-dashed border-slate-850 hover:border-slate-700/60 rounded-xl p-4 flex flex-col items-center justify-center transition cursor-pointer bg-slate-900/10 relative">
                    <Upload className="h-6 w-6 text-slate-500 mb-2" />
                    <span className="text-[10px] text-slate-400 text-center block">
                      {file ? file.name : 'Click to select PDF or Image file'}
                    </span>
                    <input
                      type="file"
                      required
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => setFile(e.target.files[0])}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={uploadProgress}
                  className="w-full py-3 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white rounded-xl text-xs font-semibold shadow-lg shadow-primary/20 transition"
                >
                  {uploadProgress ? 'Processing OCR & Analysis...' : 'Ingest Document'}
                </button>
              </form>
            </div>
          )}

          {/* RAG Chat Component */}
          <div className="glass-panel p-6 rounded-2xl">
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="h-5 w-5 text-primary glow-effect" />
              <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider">Chat with Contracts (RAG)</h4>
            </div>
            <form onSubmit={handleRAGQuery} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Select Vendor</label>
                <select
                  required
                  value={chatVendorId}
                  onChange={(e) => setChatVendorId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-slate-350 focus:outline-none focus:border-primary transition cursor-pointer"
                >
                  <option value="">Query against contracts for...</option>
                  {vendors?.map(v => (
                    <option key={v._id} value={v._id}>{v.name}</option>
                  ))}
                </select>
              </div>

              <div className="relative">
                <input
                  type="text"
                  required
                  value={chatQuery}
                  onChange={(e) => setChatQuery(e.target.value)}
                  placeholder="e.g. What is the liability cap?"
                  className="w-full pl-3 pr-10 py-3 rounded-xl bg-slate-900/60 border border-slate-800 text-xs text-white focus:outline-none focus:border-primary transition"
                />
                <button
                  type="submit"
                  disabled={chatLoading}
                  className="absolute right-2.5 top-2.5 p-1 bg-primary text-white rounded-lg hover:bg-primary-hover transition shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {/* AI Answers output display */}
            {(chatAnswer || chatLoading) && (
              <div className="mt-4 p-4 bg-slate-950/60 rounded-xl border border-slate-900 text-[11px] space-y-3">
                <div className="font-semibold text-slate-300 flex items-center gap-1.5 border-b border-slate-850 pb-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-primary" />
                  <span>AI Analyst Answering:</span>
                </div>
                
                {chatLoading ? (
                  <div className="flex items-center gap-2 text-slate-500 py-2">
                    <div className="animate-spin rounded-full h-3 w-3 border-b border-primary" />
                    <span>Searching vector indexes...</span>
                  </div>
                ) : (
                  <div className="text-slate-400 leading-relaxed max-h-48 overflow-y-auto whitespace-pre-line pr-1">
                    {chatAnswer}
                  </div>
                )}

                {/* Sources Reference list */}
                {chatSources.length > 0 && (
                  <div className="pt-2 border-t border-slate-850 space-y-1.5">
                    <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider">Semantic Sources ({chatSources.length})</span>
                    <div className="space-y-1 max-h-24 overflow-y-auto pr-1">
                      {chatSources.map((src, i) => (
                        <div key={i} className="p-1.5 bg-slate-900/40 rounded border border-slate-850 text-[9px] text-slate-450 flex justify-between items-center">
                          <span className="truncate max-w-[150px]" title={src.fileName}>{src.fileName} ({src.category})</span>
                          <span className="font-semibold text-emerald-400 font-mono">Sim: {src.similarityScore}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Documents list table + detailed view drawer */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-panel p-6 rounded-2xl">
            <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider mb-6">Contract & Audit Storage</h4>
            
            {isLoading ? (
              <div className="py-16 text-center">
                <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-primary mx-auto mb-3" />
                <p className="text-xs text-slate-500 font-semibold uppercase">Connecting vector node...</p>
              </div>
            ) : documents?.length === 0 ? (
              <div className="py-12 text-center text-slate-500 text-xs">
                <FolderOpen className="h-8 w-8 mx-auto text-slate-700 mb-2" />
                <span>No uploaded documents in this organization.</span>
              </div>
            ) : (
              <div className="space-y-3.5 max-h-[580px] overflow-y-auto pr-2">
                {documents?.map((doc) => (
                  <div
                    key={doc._id}
                    onClick={() => setActiveDoc(doc)}
                    className={`p-4 rounded-xl border transition cursor-pointer flex justify-between items-center ${
                      activeDoc?._id === doc._id
                        ? 'bg-slate-900/80 border-primary shadow-lg shadow-primary/5'
                        : 'bg-slate-900/20 border-slate-800 hover:border-slate-700/60'
                    }`}
                  >
                    <div className="flex gap-4 items-center min-w-0">
                      <div className="h-10 w-10 bg-slate-950/60 rounded-lg flex items-center justify-center shrink-0 border border-slate-850 text-slate-400">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <h5 className="font-bold text-xs text-white truncate max-w-[280px]">{doc.fileName}</h5>
                        <div className="flex gap-2.5 items-center mt-1 text-[10px] text-slate-400 font-medium">
                          <span className="uppercase text-slate-500 font-bold">{doc.category}</span>
                          <span>•</span>
                          <span>{Math.round(doc.fileSize / 1024)} KB</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold border ${
                        doc.status === 'analyzed' 
                          ? 'bg-emerald-950/20 text-emerald-400 border-emerald-900/40'
                          : doc.status === 'error'
                          ? 'bg-rose-950/20 text-rose-400 border-rose-900/40'
                          : 'bg-amber-950/20 text-amber-400 border-amber-900/40'
                      }`}>
                        {doc.status.toUpperCase()}
                      </span>
                      <ChevronRight className="h-4 w-4 text-slate-500" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* AI Analysis View Drawer */}
          {activeDoc && activeDoc.status === 'analyzed' && (
            <div className="glass-panel p-6 rounded-2xl border border-primary/20 shadow-xl space-y-6">
              <div className="flex justify-between items-start border-b border-slate-850 pb-4">
                <div>
                  <h4 className="text-sm font-bold text-white">{activeDoc.fileName} AI Assessment</h4>
                  <p className="text-[10px] text-slate-400 mt-1">Uploaded by: {activeDoc.uploadedBy?.firstName} {activeDoc.uploadedBy?.lastName}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                  activeDoc.aiAnalysis?.riskRating === 'High'
                    ? 'bg-rose-950/30 text-rose-400 border-rose-850'
                    : activeDoc.aiAnalysis?.riskRating === 'Medium'
                    ? 'bg-amber-950/30 text-amber-400 border-amber-850'
                    : 'bg-emerald-950/30 text-emerald-400 border-emerald-850'
                }`}>
                  {activeDoc.aiAnalysis?.riskRating} Risk rating
                </span>
              </div>

              {/* Summary */}
              <div className="space-y-1.5">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">AI Contract Summary</span>
                <p className="text-xs text-slate-300 leading-relaxed">{activeDoc.aiAnalysis?.summary}</p>
              </div>

              {/* Extracted Clauses */}
              <div className="space-y-3">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Extracted Key Clauses</span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {Object.entries(activeDoc.aiAnalysis?.keyClauses || {}).map(([key, val]) => (
                    <div key={key} className="p-3 bg-slate-950/40 rounded-xl border border-slate-850 space-y-1">
                      <span className="text-[9px] font-bold text-primary uppercase tracking-wide block">{key.replace('_', ' ')}</span>
                      <p className="text-[11px] text-slate-400 leading-relaxed leading-normal">{val}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Compliance issues */}
              {activeDoc.aiAnalysis?.complianceDetected?.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">Compliance Warnings / Issues</span>
                  <div className="space-y-1.5">
                    {activeDoc.aiAnalysis.complianceDetected.map((issue, i) => (
                      <div key={i} className="p-2.5 bg-rose-950/20 rounded-lg border border-rose-900/30 text-[10px] text-rose-300 flex items-start gap-2.5">
                        <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
                        <span>{issue}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      </div>
    </Layout>
  );
};
