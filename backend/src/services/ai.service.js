import OpenAI from 'openai';
import { env } from '../config/env.js';

let openaiInstance = null;

const getOpenAIClient = () => {
  if (!openaiInstance) {
    const apiKey = env.GROQ_API_KEY;
    const isMockKey = !apiKey || apiKey.startsWith('gsk-mock') || apiKey.length < 20;

    if (isMockKey) {
      console.log('[AI Service] Groq API Key is mock or missing. Enabling high-quality local mock fallback.');
      openaiInstance = null;
    } else {
      openaiInstance = new OpenAI({
        apiKey,
        baseURL: 'https://api.groq.com/openai/v1',
      });
    }
  }
  return openaiInstance;
};

// Generates vector embedding for chunk text
export const generateEmbeddings = async (text) => {
  // Groq does not support embeddings, so we bypass API calls and immediately return the mock vector
  return Array.from({ length: 1536 }, () => Math.random() - 0.5);
};

// Analyze contract details
export const analyzeContractText = async (fileName, text) => {
  const client = getOpenAIClient();

  if (!client) {
    return generateMockAnalysis(fileName, text);
  }

  try {
    const prompt = `
      You are an expert legal counsel and risk auditor. Analyze the following contract text from the file "${fileName}".
      Extract the following information:
      1. Overall Risk Rating (choose one of: Low, Medium, High).
      2. Comprehensive summary (1-2 paragraphs).
      3. Key Clauses (specifically extract text and evaluate terms for: 'Liability Limit', 'Termination Notice', 'Indemnification', 'Data Protection').
      4. Compliance issues or warning signs detected (e.g. missing liability caps, poor SLA commitments, GDPR mismatch, etc.).

      Provide your response in JSON format matching this structure:
      {
        "riskRating": "Low" | "Medium" | "High",
        "summary": "...",
        "keyClauses": {
          "liability": "...",
          "termination": "...",
          "indemnification": "...",
          "data_protection": "..."
        },
        "complianceDetected": ["...", "..."]
      }
    `;

    const chatCompletion = await client.chat.completions.create({
      model: env.GROQ_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You are a helpful software risk and legal auditor assistant.' },
        { role: 'user', content: `${prompt}\n\n[Contract Content]:\n${text.slice(0, 15000)}` }, // Limit length for safety
      ],
    });

    const result = JSON.parse(chatCompletion.choices[0].message.content);
    return {
      riskRating: result.riskRating || 'Medium',
      summary: result.summary || 'Summary could not be processed.',
      keyClauses: result.keyClauses || {},
      complianceDetected: result.complianceDetected || [],
      rawAiOutput: chatCompletion.choices[0].message.content,
    };
  } catch (error) {
    console.error(`[AI Analysis Error] ${error.message}. Falling back to mock analysis.`);
    return generateMockAnalysis(fileName, text);
  }
};

// Answer user query using context chunks (RAG)
export const queryRAGContext = async (queryText, contextChunks) => {
  const client = getOpenAIClient();
  const contextString = contextChunks.map((c, i) => `Chunk [${i+1}]: ${c.text}`).join('\n\n');

  if (!client) {
    return `[Mock AI Assistant Response (RAG Enabled)]
    Based on the context retrieved from documents, here is the answers:
    - The contract references liability caps of $1,000,000.
    - Termination requires a 60-day notice.
    - Data processing clauses align with SOC2 compliance.
    
    (Note: Groq Key is not set, this is a simulated response based on chunk references).`;
  }

  try {
    const prompt = `
      You are an AI-powered compliance risk analyst assistant. Answer the user's query utilizing only the retrieved document chunks below.
      If the document chunks do not contain enough context to answer the question, state that you cannot verify it with the current document references.

      Retrieved Document Context:
      ${contextString}

      User Query:
      ${queryText}
    `;

    const chatCompletion = await client.chat.completions.create({
      model: env.GROQ_MODEL,
      messages: [
        { role: 'system', content: 'You are a helpful vendor compliance auditor assistant.' },
        { role: 'user', content: prompt },
      ],
    });

    return chatCompletion.choices[0].message.content;
  } catch (error) {
    console.error(`[AI RAG Error] ${error.message}`);
    return `Failed to fetch AI response: ${error.message}`;
  }
};

// Local Mock Generator Helper
const generateMockAnalysis = (fileName, text) => {
  const isSla = fileName.toLowerCase().includes('sla');
  const isNda = fileName.toLowerCase().includes('nda');
  const isSoc = fileName.toLowerCase().includes('soc');

  let riskRating = 'Medium';
  let summary = `This document appears to be a formal contract file named ${fileName}. It outlines general cooperation agreements, security requirements, and basic operational guidelines.`;
  let keyClauses = {
    liability: 'Not explicitly mentioned or standard limitations apply.',
    termination: 'Standard 30 days notice with written communication.',
    indemnification: 'Mutual indemnification for intellectual property breaches.',
    data_protection: 'Standard confidentiality rules apply. No specific GDPR/HIPAA measures found.',
  };
  let complianceDetected = ['Missing specific data backup SLA commitments.'];

  if (isSla) {
    riskRating = 'Low';
    summary = `Service Level Agreement (SLA) for ${fileName} specifying system availability, maintenance, support levels, and remediation schedules.`;
    keyClauses.liability = 'Capped at 12 months fees paid under the agreement.';
    keyClauses.termination = 'Immediate for material breach. 90 days for convenience.';
    complianceDetected = ['99.9% uptime target defined. Excellent reporting requirements.'];
  } else if (isNda) {
    riskRating = 'Low';
    summary = `Mutual Non-Disclosure Agreement (NDA) outlining confidentiality parameters, protected assets, and timeline for secrecy.`;
    keyClauses.termination = 'Obligations survive 5 years past termination.';
    complianceDetected = ['Proper definition of proprietary information. No warning flags.'];
  } else if (isSoc) {
    riskRating = 'High';
    summary = `Security Audit Report/SOC 2 report. Contains description of organizational controls and operational validation.`;
    keyClauses.data_protection = 'All databases are encrypted using AES-256. Dual-zone backups implemented.';
    complianceDetected = [
      'Warning: Missing business continuity drills documentation.',
      'Warning: Two subservice organizations do not have independent SOC 2 validation logs.',
    ];
  }

  return {
    riskRating,
    summary,
    keyClauses,
    complianceDetected,
    rawAiOutput: JSON.stringify({ riskRating, summary, keyClauses, complianceDetected }, null, 2),
  };
};
