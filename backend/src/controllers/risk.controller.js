import { Vendor } from '../models/Vendor.js';
import { Document } from '../models/Document.js';
import { ApiError } from '../middleware/error.middleware.js';
import { logActivity } from '../models/AuditLog.js';

// Baseline risk scores for industries
const INDUSTRY_BASELINES = {
  finance: 80,
  healthcare: 75,
  software: 50,
  retail: 40,
  marketing: 25,
  hr: 20,
  other: 30,
};

// Calculate detailed risk breakdown for a vendor
export const calculateVendorRisk = async (req, res, next) => {
  try {
    const { vendorId } = req.params;

    const vendor = await Vendor.findOne({ _id: vendorId, tenantId: req.tenantId });
    if (!vendor) {
      return next(new ApiError(404, 'Vendor not found.'));
    }

    // 1. Industry Baseline (30% weight)
    const industryKey = vendor.industry.toLowerCase().trim();
    const industryBase = INDUSTRY_BASELINES[industryKey] || INDUSTRY_BASELINES.other;
    const industryContribution = industryBase * 0.30;

    // 2. Questionnaire Performance (40% weight)
    // Questionnaire score represents compliance, so 100 - score is the risk
    let questionnaireBase = 50; // Default to mid-point if none submitted
    if (vendor.questionnaires && vendor.questionnaires.length > 0) {
      const submitted = vendor.questionnaires.filter(q => q.status === 'submitted' || q.status === 'reviewed');
      if (submitted.length > 0) {
        const avgScore = submitted.reduce((acc, q) => acc + q.score, 0) / submitted.length;
        questionnaireBase = 100 - avgScore; // Risk is inverse of compliance score
      }
    }
    const questionnaireContribution = questionnaireBase * 0.40;

    // 3. AI Contract Clause Analysis (30% weight)
    // Gather documents uploaded for vendor
    const documents = await Document.find({ vendorId, tenantId: req.tenantId });
    let contractBase = 30; // Default baseline risk if no contracts
    if (documents.length > 0) {
      const analyzed = documents.filter(d => d.status === 'analyzed');
      if (analyzed.length > 0) {
        const totalPoints = analyzed.reduce((acc, doc) => {
          const rating = doc.aiAnalysis.riskRating;
          if (rating === 'High') return acc + 90;
          if (rating === 'Medium') return acc + 50;
          return acc + 15; // Low
        }, 0);
        contractBase = totalPoints / analyzed.length;
      }
    }
    const contractContribution = contractBase * 0.30;

    // Total Score
    const totalScore = Math.round(industryContribution + questionnaireContribution + contractContribution);

    // Map Score to Tier
    let riskTier = 'Low';
    if (totalScore >= 85) {
      riskTier = 'Critical';
    } else if (totalScore >= 65) {
      riskTier = 'High';
    } else if (totalScore >= 35) {
      riskTier = 'Medium';
    }

    // Save calculation
    vendor.riskScore = totalScore;
    vendor.riskTier = riskTier;
    await vendor.save();

    await logActivity({
      tenantId: req.tenantId,
      userId: req.user._id,
      action: 'RISK_CALCULATED',
      resource: 'Vendor',
      resourceId: vendor._id,
      details: { riskScore: totalScore, riskTier },
      req
    });

    res.status(200).json({
      success: true,
      message: 'Vendor risk assessment recalculated successfully.',
      data: {
        vendorId: vendor._id,
        vendorName: vendor.name,
        overallRiskScore: totalScore,
        overallRiskTier: riskTier,
        breakdown: {
          industry: {
            name: vendor.industry,
            score: industryBase,
            contribution: Math.round(industryContribution * 10) / 10,
            weight: '30%',
          },
          questionnaire: {
            count: vendor.questionnaires.length,
            calculatedRisk: questionnaireBase,
            contribution: Math.round(questionnaireContribution * 10) / 10,
            weight: '40%',
          },
          contracts: {
            count: documents.length,
            calculatedRisk: contractBase,
            contribution: Math.round(contractContribution * 10) / 10,
            weight: '30%',
          },
        },
      },
    });

  } catch (error) {
    next(error);
  }
};

// @desc    Get risk history / metrics for charts
// @route   GET /api/v1/risk/metrics
// @access  Private (Admin, RiskAssessor, Viewer)
export const getGlobalRiskMetrics = async (req, res, next) => {
  try {
    const vendors = await Vendor.find({ tenantId: req.tenantId });
    
    // Group vendors by risk tier
    const distribution = {
      Low: 0,
      Medium: 0,
      High: 0,
      Critical: 0,
    };
    
    let totalRiskSum = 0;
    vendors.forEach((v) => {
      distribution[v.riskTier] = (distribution[v.riskTier] || 0) + 1;
      totalRiskSum += v.riskScore;
    });

    const averageRisk = vendors.length > 0 ? Math.round(totalRiskSum / vendors.length) : 0;

    res.status(200).json({
      success: true,
      data: {
        totalVendors: vendors.length,
        averageRiskScore: averageRisk,
        distribution,
      },
    });
  } catch (error) {
    next(error);
  }
};
