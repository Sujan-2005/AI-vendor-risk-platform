import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { Workflow } from '../models/Workflow.js';
import { AuditLog } from '../models/AuditLog.js';

// @desc    Get aggregated stats for dashboard
// @route   GET /api/v1/dashboard/stats
// @access  Private (Admin, RiskAssessor, Viewer)
export const getDashboardStats = async (req, res, next) => {
  try {
    const tenantId = req.tenantId;

    // Run count queries in parallel
    const [
      totalVendors,
      activeVendors,
      underReviewVendors,
      totalDocuments,
      pendingApprovals,
      recentLogs,
    ] = await Promise.all([
      Vendor.countDocuments({ tenantId }),
      Vendor.countDocuments({ tenantId, status: 'active' }),
      Vendor.countDocuments({ tenantId, status: 'under_review' }),
      Document.countDocuments({ tenantId }),
      Workflow.countDocuments({ tenantId, status: 'pending' }),
      AuditLog.find({ tenantId })
        .populate('userId', 'firstName lastName')
        .sort({ timestamp: -1 })
        .limit(10),
    ]);

    // Calculate average risk score
    const vendors = await Vendor.find({ tenantId }).select('riskScore riskTier industry');
    let riskSum = 0;
    const tierCounts = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    const industryCounts = {};

    vendors.forEach((vendor) => {
      riskSum += vendor.riskScore;
      tierCounts[vendor.riskTier] = (tierCounts[vendor.riskTier] || 0) + 1;
      
      const industry = vendor.industry || 'Other';
      industryCounts[industry] = (industryCounts[industry] || 0) + 1;
    });

    const averageRiskScore = vendors.length > 0 ? Math.round(riskSum / vendors.length) : 0;

    res.status(200).json({
      success: true,
      data: {
        metrics: {
          totalVendors,
          activeVendors,
          underReviewVendors,
          totalDocuments,
          pendingApprovals,
          averageRiskScore,
        },
        distributions: {
          riskTiers: Object.entries(tierCounts).map(([name, value]) => ({ name, value })),
          industries: Object.entries(industryCounts).map(([name, value]) => ({ name, value })),
        },
        recentActivities: recentLogs.map((log) => ({
          id: log._id,
          user: log.userId ? `${log.userId.firstName} ${log.userId.lastName}` : 'System',
          action: log.action,
          resource: log.resource,
          details: log.details,
          timestamp: log.timestamp,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get audit logs
// @route   GET /api/v1/dashboard/logs
// @access  Private (Admin Only)
export const getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find({ tenantId: req.tenantId })
      .populate('userId', 'firstName lastName email')
      .sort({ timestamp: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: logs.length,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};
