import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api.js';
import { Layout } from '../components/Layout.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { 
  Plus, 
  Search, 
  SlidersHorizontal, 
  ChevronRight, 
  AlertTriangle,
  Mail,
  Send,
  Building
} from 'lucide-react';
import { Link } from 'react-router-dom';
import Dialog from '@mui/material/Dialog';

export const Vendors = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [filterRisk, setFilterRisk] = useState('all');
  const [openModal, setOpenModal] = useState(false);

  // New Vendor Form States
  const [name, setName] = useState('');
  const [industry, setIndustry] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  // Fetch Vendors
  const { data: vendors, isLoading, isError, error } = useQuery({
    queryKey: ['vendors'],
    queryFn: async () => {
      const res = await api.get('/vendor');
      return res.data.data;
    },
  });

  // Create Vendor Mutation
  const createMutation = useMutation({
    mutationFn: async (newVendor) => {
      const res = await api.post('/vendor', newVendor);
      return res.data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardStats'] });
      setOpenModal(false);
      setName('');
      setIndustry('');
      setContactEmail('');
    },
  });

  // Launch Questionnaire Mutation
  const launchQuestionnaireMutation = useMutation({
    mutationFn: async (vendorId) => {
      const res = await api.post(`/vendor/${vendorId}/questionnaire`, { templateIndex: 0 });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vendors'] });
      alert('Security questionnaire dispatched successfully!');
    },
  });

  const handleCreateVendor = (e) => {
    e.preventDefault();
    if (!name || !industry || !contactEmail) return;
    createMutation.mutate({ name, industry, contactEmail });
  };

  const getRiskBadge = (tier) => {
    switch (tier) {
      case 'Critical': return 'bg-purple-950/40 text-purple-400 border-purple-800/40';
      case 'High': return 'bg-rose-950/40 text-rose-400 border-rose-800/40';
      case 'Medium': return 'bg-amber-950/40 text-amber-400 border-amber-800/40';
      default: return 'bg-emerald-950/40 text-emerald-400 border-emerald-800/40';
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'active': return 'bg-emerald-950/20 text-emerald-400 border border-emerald-900/40';
      case 'under_review': return 'bg-amber-950/20 text-amber-400 border border-amber-900/40';
      case 'terminated': return 'bg-rose-950/20 text-rose-400 border border-rose-900/40';
      default: return 'bg-slate-800/40 text-slate-300 border border-slate-700/40';
    }
  };

  // Filter vendors logic
  const filteredVendors = vendors?.filter((vendor) => {
    const matchesSearch = vendor.name.toLowerCase().includes(search.toLowerCase()) || 
                          vendor.industry.toLowerCase().includes(search.toLowerCase());
    const matchesStatus = filterStatus === 'all' || vendor.status === filterStatus;
    const matchesRisk = filterRisk === 'all' || vendor.riskTier === filterRisk;
    return matchesSearch && matchesStatus && matchesRisk;
  }) || [];

  return (
    <Layout title="Vendor Directory">
      {/* Search and Filter Panel */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center mb-8">
        <div className="relative w-full md:max-w-md">
          <Search className="absolute left-3.5 top-3.5 h-4.5 w-4.5 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendors by name or industry..."
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary transition"
          />
        </div>

        <div className="flex flex-wrap gap-3 items-center w-full md:w-auto">
          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3.5 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-primary transition cursor-pointer"
          >
            <option value="all">All Statuses</option>
            <option value="onboarding">Onboarding</option>
            <option value="active">Active</option>
            <option value="under_review">Under Review</option>
            <option value="terminated">Terminated</option>
          </select>

          {/* Risk Filter */}
          <select
            value={filterRisk}
            onChange={(e) => setFilterRisk(e.target.value)}
            className="px-3.5 py-3 rounded-xl bg-slate-900/40 border border-slate-800 text-xs text-slate-300 focus:outline-none focus:border-primary transition cursor-pointer"
          >
            <option value="all">All Risks</option>
            <option value="Low">Low Risk</option>
            <option value="Medium">Medium Risk</option>
            <option value="High">High Risk</option>
            <option value="Critical">Critical Risk</option>
          </select>

          {user && ['Admin', 'RiskAssessor'].includes(user.role) && (
            <button
              onClick={() => setOpenModal(true)}
              className="flex items-center gap-2 px-4 py-3 bg-primary hover:bg-primary-hover active:scale-[0.99] text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-primary/20"
            >
              <Plus className="h-4 w-4" />
              <span>Add Vendor</span>
            </button>
          )}
        </div>
      </div>

      {/* Vendors Data Grid */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        {isLoading ? (
          <div className="py-20 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-3" />
            <p className="text-xs text-slate-400 font-semibold uppercase">Mapping Vendor records...</p>
          </div>
        ) : isError ? (
          <div className="p-8 text-center text-rose-455">
            Failed to load directory details: {error.message}
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="py-16 text-center text-slate-500">
            <Building className="h-10 w-10 mx-auto mb-3 text-slate-700" />
            <p className="text-sm">No vendors found matching selection.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-[10px] uppercase tracking-wider text-slate-400 font-bold bg-slate-950/20">
                  <th className="py-4 px-6">Organization</th>
                  <th className="py-4 px-6">Vertical</th>
                  <th className="py-4 px-6">Risk Tier</th>
                  <th className="py-4 px-6">Risk Index</th>
                  <th className="py-4 px-6">Status</th>
                  <th className="py-4 px-6 text-center">Questionnaires</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/40 text-xs text-slate-350">
                {filteredVendors.map((vendor) => (
                  <tr key={vendor._id} className="hover:bg-slate-800/15 transition group">
                    <td className="py-4 px-6">
                      <Link to={`/vendors/${vendor._id}`} className="hover:underline font-bold text-white block">
                        {vendor.name}
                      </Link>
                      <span className="text-[10px] text-slate-500 font-semibold block mt-0.5">{vendor.contactEmail}</span>
                    </td>
                    <td className="py-4 px-6 text-slate-400">{vendor.industry}</td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold ${getRiskBadge(vendor.riskTier)}`}>
                        {vendor.riskTier}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-bold text-slate-200">
                      {vendor.riskScore} / 100
                    </td>
                    <td className="py-4 px-6">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${getStatusBadge(vendor.status)}`}>
                        {vendor.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-center text-slate-400">
                      {vendor.questionnaires?.length || 0} initiated
                    </td>
                    <td className="py-4 px-6 text-right">
                      <div className="flex items-center justify-end gap-2.5">
                        {vendor.questionnaires?.length === 0 && user && ['Admin', 'RiskAssessor'].includes(user.role) && (
                          <button
                            onClick={() => launchQuestionnaireMutation.mutate(vendor._id)}
                            title="Send standard compliance assessment"
                            className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-emerald-400 hover:bg-emerald-950/25 hover:border-emerald-800/40 transition"
                          >
                            <Send className="h-4 w-4" />
                          </button>
                        )}
                        <Link
                          to={`/vendors/${vendor._id}`}
                          className="p-2 bg-slate-900 border border-slate-800 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
                        >
                          <ChevronRight className="h-4 w-4" />
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Vendor Dialog Modal */}
      <Dialog
        open={openModal}
        onClose={() => setOpenModal(false)}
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
          <h3 className="text-lg font-bold text-white mb-6">Create Vendor Profile</h3>
          <form onSubmit={handleCreateVendor} className="space-y-4">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Company Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vendor Inc"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary transition"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Industry Vertical</label>
              <select
                required
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-slate-300 focus:outline-none focus:border-primary transition cursor-pointer"
              >
                <option value="">Select industry vertical...</option>
                <option value="Software">Software & SaaS</option>
                <option value="Finance">Financial Services</option>
                <option value="Healthcare">Healthcare & Biotech</option>
                <option value="Retail">Retail & E-commerce</option>
                <option value="Marketing">Marketing / Advertising</option>
                <option value="HR">HR Services</option>
                <option value="Other">Other Category</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Primary Contact Email</label>
              <div className="relative">
                <Mail className="absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
                <input
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  placeholder="contact@vendor.com"
                  className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-slate-900/70 border border-slate-800 text-sm text-white focus:outline-none focus:border-primary transition"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-8">
              <button
                type="button"
                onClick={() => setOpenModal(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-850 text-xs font-semibold text-slate-400 border border-slate-800 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-5 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-xl text-xs font-semibold shadow-lg shadow-primary/20 transition"
              >
                {createMutation.isPending ? 'Provisioning...' : 'Provision Profile'}
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    </Layout>
  );
};
