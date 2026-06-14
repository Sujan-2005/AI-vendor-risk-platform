import mongoose from 'mongoose';

const contactSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, default: '' },
  role: { type: String, default: 'Contact' },
});

const questionAnswerSchema = new mongoose.Schema({
  question: { type: String, required: true },
  answer: { type: String, default: '' },
  complianceStatus: { 
    type: String, 
    enum: ['Compliant', 'Non-Compliant', 'Not Applicable', 'Pending Review'], 
    default: 'Pending Review' 
  },
  comments: { type: String, default: '' }
});

const questionnaireSchema = new mongoose.Schema({
  title: { type: String, required: true },
  status: { 
    type: String, 
    enum: ['sent', 'submitted', 'reviewed'], 
    default: 'sent' 
  },
  questions: [questionAnswerSchema],
  score: { type: Number, default: 0 }, // Score from 0 to 100 for this questionnaire
  submittedAt: { type: Date },
}, { timestamps: true });

const vendorSchema = new mongoose.Schema(
  {
    tenantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Tenant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    industry: {
      type: String,
      required: true,
      trim: true,
    },
    status: {
      type: String,
      enum: ['onboarding', 'active', 'under_review', 'terminated'],
      default: 'onboarding',
    },
    riskScore: {
      type: Number,
      default: 0, // 0 to 100 where 100 is critical risk
    },
    riskTier: {
      type: String,
      enum: ['Low', 'Medium', 'High', 'Critical'],
      default: 'Low',
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    contacts: [contactSchema],
    questionnaires: [questionnaireSchema],
  },
  {
    timestamps: true,
  }
);

// Query middleware to always filter by tenantId
vendorSchema.pre('find', function () {
  if (this.getQuery().tenantId === undefined && global.currentTenantId) {
    this.where({ tenantId: global.currentTenantId });
  }
});

export const Vendor = mongoose.model('Vendor', vendorSchema);
export const QuestionnaireTemplates = [
  {
    title: 'Standard Security & Privacy Assessment',
    questions: [
      { question: 'Do you encrypt sensitive data at rest and in transit?' },
      { question: 'Do you undergo annual third-party security audits (e.g. SOC 2, ISO 27001)?' },
      { question: 'Do you have a documented business continuity and disaster recovery plan?' },
      { question: 'What is your process for managing access control and user provisioning?' },
      { question: 'Do you perform regular vulnerability scanning and penetration testing?' },
    ],
  },
];
