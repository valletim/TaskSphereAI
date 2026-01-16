import { z } from "zod";

// Role and Object Type definitions
export const ROLES = ["Support", "Sales", "CSM", "SDR", "Custom"] as const;
export const OBJECT_TYPES = ["Case", "Opportunity", "Lead", "Account"] as const;

export const scopeSchema = z.object({
  role: z.enum(ROLES).default("Support"),
  objectType: z.enum(OBJECT_TYPES).default("Case"),
});

// Keywords selector (works across all object types)
export const keywordsSelectorSchema = z.object({
  include: z.array(z.string()).default([]),
  exclude: z.array(z.string()).default([]),
  matchType: z.enum(["contains", "exact", "startsWith"]).default("contains"),
  operator: z.enum(["AND", "OR"]).default("OR"),
});

// Case-specific categorization
export const caseCategorization = z.object({
  productFamily: z.array(z.string()).default([]),
  issueType: z.array(z.string()).default([]),
  subIssueType: z.array(z.string()).default([]),
  caseOrigin: z.array(z.string()).default([]),
  queue: z.array(z.string()).default([]),
  segment: z.array(z.string()).default([]),
  region: z.array(z.string()).default([]),
  priority: z.array(z.string()).default([]),
  operator: z.enum(["AND", "OR"]).default("AND"),
});

// Opportunity-specific categorization
export const opportunityCategorization = z.object({
  stage: z.array(z.string()).default([]),
  owner: z.array(z.string()).default([]),
  region: z.array(z.string()).default([]),
  riskFlag: z.array(z.string()).default([]),
  amountRange: z.array(z.string()).default([]),
  daysSinceActivityRange: z.array(z.string()).default([]),
  operator: z.enum(["AND", "OR"]).default("AND"),
});

// Lead-specific categorization
export const leadCategorization = z.object({
  source: z.array(z.string()).default([]),
  status: z.array(z.string()).default([]),
  region: z.array(z.string()).default([]),
  lastContactedDaysRange: z.array(z.string()).default([]),
  operator: z.enum(["AND", "OR"]).default("AND"),
});

// Account-specific categorization
export const accountCategorization = z.object({
  tier: z.array(z.string()).default([]),
  industry: z.array(z.string()).default([]),
  region: z.array(z.string()).default([]),
  healthScoreRange: z.array(z.string()).default([]),
  riskFlag: z.array(z.string()).default([]),
  operator: z.enum(["AND", "OR"]).default("AND"),
});

// Unified categorization that works for any object type
export const categorizationSelectorSchema = z.object({
  productFamily: z.array(z.string()).optional().default([]),
  issueType: z.array(z.string()).optional().default([]),
  subIssueType: z.array(z.string()).optional().default([]),
  caseOrigin: z.array(z.string()).optional().default([]),
  queue: z.array(z.string()).optional().default([]),
  segment: z.array(z.string()).optional().default([]),
  region: z.array(z.string()).optional().default([]),
  priority: z.array(z.string()).optional().default([]),
  stage: z.array(z.string()).optional().default([]),
  owner: z.array(z.string()).optional().default([]),
  riskFlag: z.array(z.string()).optional().default([]),
  amountRange: z.array(z.string()).optional().default([]),
  daysSinceActivityRange: z.array(z.string()).optional().default([]),
  source: z.array(z.string()).optional().default([]),
  status: z.array(z.string()).optional().default([]),
  lastContactedDaysRange: z.array(z.string()).optional().default([]),
  tier: z.array(z.string()).optional().default([]),
  industry: z.array(z.string()).optional().default([]),
  healthScoreRange: z.array(z.string()).optional().default([]),
  operator: z.enum(["AND", "OR"]).default("AND"),
}).partial();

export const intentSelectorSchema = z.object({
  label: z.string().default(""),
  minConfidence: z.number().min(0).max(1).default(0.5),
});

export const selectorSchema = z.object({
  mode: z.enum(["keywords", "categorization", "intent", "combined"]).default("keywords"),
  keywords: keywordsSelectorSchema.optional(),
  categorization: categorizationSelectorSchema.optional(),
  intent: intentSelectorSchema.optional(),
});

// Workflow trigger conditions (extended for all object types)
export const triggerSchema = z.object({
  caseType: z.string().optional(),
  errorCode: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  product: z.string().optional(),
  priority: z.string().optional(),
  region: z.string().optional(),
  stage: z.string().optional(),
  riskFlag: z.string().optional(),
  daysInactive: z.number().optional(),
  healthScore: z.string().optional(),
  status: z.string().optional(),
});

// All possible action types across all object types
export const ALL_ACTION_TYPES = [
  // Support/Case actions
  "attachKB",
  "addNote",
  "assignQueue",
  "notifyChannel",
  "closeCase",
  "escalate",
  "tagIncident",
  // Sales/Opportunity actions
  "createTask",
  "sendEmail",
  "updateOpportunityField",
  "scheduleMeeting",
  // CSM/Account actions
  "scheduleQBR",
  "flagRisk",
  // SDR/Lead actions
  "updateLeadStatus",
] as const;

// Workflow actions
export const actionSchema = z.object({
  type: z.enum(ALL_ACTION_TYPES),
  value: z.string(),
});

// Safeguards
export const safeguardsSchema = z.object({
  allowedActions: z.array(z.string()),
  roleRequired: z.string().optional(),
  maxCasesPerRun: z.number().default(50),
  expirationDate: z.string().optional(),
});

// Complete workflow
export const workflowSchema = z.object({
  trigger: triggerSchema,
  actions: z.array(actionSchema),
  safeguards: safeguardsSchema,
});

// Bot schema with scope, selector and version
export const botSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  scope: scopeSchema.optional(),
  workflow: workflowSchema,
  selector: selectorSchema.optional(),
  status: z.enum(["draft", "active", "inactive"]),
  connectors: z.array(z.string()),
  createdBy: z.string(),
  createdAt: z.string(),
  updatedAt: z.string().optional(),
  expiresAt: z.string().optional(),
  version: z.number().default(1),
});

export const insertBotSchema = botSchema.omit({ id: true, createdAt: true, version: true, updatedAt: true });

// Bot template for quick start
export const botTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  role: z.enum(ROLES),
  objectType: z.enum(OBJECT_TYPES),
  defaultSelector: selectorSchema,
  defaultWorkflow: workflowSchema,
  icon: z.string().optional(),
});

// Enhanced mock case for simulation with categorization and intent fields
export const mockCaseSchema = z.object({
  caseId: z.string(),
  subject: z.string(),
  description: z.string(),
  caseType: z.string(),
  errorCode: z.string(),
  keywords: z.array(z.string()),
  product: z.string(),
  priority: z.string(),
  region: z.string(),
  productFamily: z.string(),
  issueType: z.string(),
  subIssueType: z.string(),
  caseOrigin: z.string(),
  queue: z.string(),
  segment: z.string(),
  detectedIntent: z.string(),
  intentConfidence: z.number(),
});

// Mock Opportunity schema
export const mockOpportunitySchema = z.object({
  opportunityId: z.string(),
  accountName: z.string(),
  owner: z.string(),
  stage: z.string(),
  amount: z.number(),
  renewalDate: z.string(),
  daysSinceLastActivity: z.number(),
  riskFlag: z.string(),
  region: z.string(),
  keywords: z.array(z.string()),
  detectedIntent: z.string(),
  intentConfidence: z.number(),
});

// Mock Lead schema
export const mockLeadSchema = z.object({
  leadId: z.string(),
  name: z.string(),
  company: z.string(),
  title: z.string(),
  source: z.string(),
  status: z.string(),
  lastContactedDays: z.number(),
  region: z.string(),
  keywords: z.array(z.string()),
  detectedIntent: z.string(),
  intentConfidence: z.number(),
});

// Mock Account schema
export const mockAccountSchema = z.object({
  accountId: z.string(),
  name: z.string(),
  tier: z.string(),
  industry: z.string(),
  healthScore: z.number(),
  renewalDate: z.string(),
  region: z.string(),
  riskFlag: z.string(),
  keywords: z.array(z.string()),
  detectedIntent: z.string(),
  intentConfidence: z.number(),
});

// Run result with selector matching details
export const runResultSchema = z.object({
  id: z.string(),
  botId: z.string(),
  botName: z.string(),
  objectType: z.enum(OBJECT_TYPES).optional(),
  executedAt: z.string(),
  totalCases: z.number(),
  totalScanned: z.number().optional(),
  totalMatched: z.number().optional(),
  matchedCases: z.number(),
  actionsExecuted: z.number(),
  blockedActions: z.number(),
  status: z.enum(["success", "partial", "failed"]),
  details: z.array(z.object({
    caseId: z.string(),
    matched: z.boolean(),
    matchedRules: z.array(z.string()).optional(),
    actionsApplied: z.array(z.string()),
    blocked: z.array(z.string()).optional(),
  })),
});

// Audit log entry with version tracking
export const auditLogSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  userRole: z.string(),
  botId: z.string().optional(),
  botName: z.string().optional(),
  botRole: z.string().optional(),
  objectType: z.string().optional(),
  action: z.enum([
    "bot_created",
    "bot_edited",
    "bot_activated",
    "bot_deactivated",
    "bot_deleted",
    "run_executed",
  ]),
  outcome: z.string(),
  details: z.string().optional(),
  version: z.number().optional(),
});

// Validation result
export const validationResultSchema = z.object({
  valid: z.boolean(),
  errors: z.array(z.object({
    code: z.string(),
    message: z.string(),
    severity: z.enum(["error", "warning"]),
    fix: z.string(),
  })),
});

// Stats
export const statsSchema = z.object({
  botsCreated: z.number(),
  activeBots: z.number(),
  runsToday: z.number(),
  successRate: z.number(),
});

// Types
export type Role = typeof ROLES[number];
export type ObjectType = typeof OBJECT_TYPES[number];
export type Scope = z.infer<typeof scopeSchema>;
export type KeywordsSelector = z.infer<typeof keywordsSelectorSchema>;
export type CategorizationSelector = z.infer<typeof categorizationSelectorSchema>;
export type IntentSelector = z.infer<typeof intentSelectorSchema>;
export type Selector = z.infer<typeof selectorSchema>;
export type Trigger = z.infer<typeof triggerSchema>;
export type Action = z.infer<typeof actionSchema>;
export type Safeguards = z.infer<typeof safeguardsSchema>;
export type Workflow = z.infer<typeof workflowSchema>;
export type Bot = z.infer<typeof botSchema>;
export type InsertBot = z.infer<typeof insertBotSchema>;
export type BotTemplate = z.infer<typeof botTemplateSchema>;
export type MockCase = z.infer<typeof mockCaseSchema>;
export type MockOpportunity = z.infer<typeof mockOpportunitySchema>;
export type MockLead = z.infer<typeof mockLeadSchema>;
export type MockAccount = z.infer<typeof mockAccountSchema>;
export type RunResult = z.infer<typeof runResultSchema>;
export type AuditLog = z.infer<typeof auditLogSchema>;
export type ValidationResult = z.infer<typeof validationResultSchema>;
export type Stats = z.infer<typeof statsSchema>;

// Connectors list
export const CONNECTORS = [
  "Dynamics",
  "Salesforce",
  "Oracle",
  "CSP",
  "Inspector",
  "JAM",
] as const;

// Actions by Object Type
export const CASE_ACTIONS = [
  "attachKB",
  "addNote",
  "assignQueue",
  "notifyChannel",
  "closeCase",
  "escalate",
  "tagIncident",
] as const;

export const OPPORTUNITY_ACTIONS = [
  "createTask",
  "sendEmail",
  "notifyChannel",
  "updateOpportunityField",
  "scheduleMeeting",
] as const;

export const ACCOUNT_ACTIONS = [
  "createTask",
  "notifyChannel",
  "scheduleQBR",
  "flagRisk",
  "sendEmail",
] as const;

export const LEAD_ACTIONS = [
  "sendEmail",
  "createTask",
  "notifyChannel",
  "updateLeadStatus",
] as const;

// Actions requiring elevated permissions by object type
export const LEAD_REQUIRED_ACTIONS = ["closeCase", "escalate", "updateOpportunityField"] as const;

// Allowed actions mapping (for backward compatibility)
export const ALLOWED_ACTIONS = CASE_ACTIONS;

// Selector options for dropdowns - Case
export const PRODUCT_FAMILIES = ["Recruiter", "Sales Navigator", "Learning", "Marketing", "Ads", "Premium"] as const;
export const ISSUE_TYPES = ["Provisioning", "Access/Login", "Billing", "Technical", "Feature Request", "Integration"] as const;
export const SUB_ISSUE_TYPES = ["Setup", "Permissions", "Sync", "API", "Data", "Performance"] as const;
export const CASE_ORIGINS = ["Web", "Email", "Phone", "Chat", "API", "Social"] as const;
export const QUEUES = ["Tier1", "Tier2", "Tier3", "Escalation", "Billing", "Technical"] as const;
export const SEGMENTS = ["Enterprise", "Mid-Market", "SMB", "Individual"] as const;
export const REGIONS = ["AMER", "EMEA", "APAC", "LATAM"] as const;
export const PRIORITIES = ["P0", "P1", "P2", "P3"] as const;
export const INTENT_LABELS = ["Provisioning Issue", "Refund", "Access/Login", "Job Posting", "Contract", "Billing", "Renewal Interest", "Churn Risk", "Expansion", "Support Request"] as const;

// Selector options - Opportunity
export const OPPORTUNITY_STAGES = ["Prospecting", "Qualification", "Proposal", "Negotiation", "Closed Won", "Closed Lost"] as const;
export const RISK_FLAGS = ["None", "Low", "Medium", "High", "Critical"] as const;
export const AMOUNT_RANGES = ["<$10K", "$10K-$50K", "$50K-$100K", "$100K-$500K", ">$500K"] as const;
export const DAYS_INACTIVE_RANGES = ["0-7 days", "8-14 days", "15-30 days", "31-60 days", ">60 days"] as const;

// Selector options - Lead
export const LEAD_SOURCES = ["Website", "LinkedIn", "Referral", "Event", "Cold Outreach", "Inbound"] as const;
export const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Nurturing", "Disqualified", "Converted"] as const;
export const LAST_CONTACTED_RANGES = ["Today", "1-2 days", "3-7 days", "8-14 days", ">14 days"] as const;

// Selector options - Account
export const ACCOUNT_TIERS = ["Strategic", "Enterprise", "Mid-Market", "SMB"] as const;
export const INDUSTRIES = ["Technology", "Finance", "Healthcare", "Retail", "Manufacturing", "Education", "Other"] as const;
export const HEALTH_SCORE_RANGES = ["0-20 (Critical)", "21-40 (At Risk)", "41-60 (Needs Attention)", "61-80 (Healthy)", "81-100 (Excellent)"] as const;

// Get actions for a specific object type
export function getActionsForObjectType(objectType: ObjectType): readonly string[] {
  switch (objectType) {
    case "Case": return CASE_ACTIONS;
    case "Opportunity": return OPPORTUNITY_ACTIONS;
    case "Lead": return LEAD_ACTIONS;
    case "Account": return ACCOUNT_ACTIONS;
    default: return CASE_ACTIONS;
  }
}

// Action descriptions for UI
export const ACTION_DESCRIPTIONS: Record<string, string> = {
  attachKB: "Attach a knowledge base article",
  addNote: "Add an internal note to the record",
  assignQueue: "Assign to a specific queue",
  notifyChannel: "Send notification to a Slack/Teams channel",
  closeCase: "Close the case with resolution",
  escalate: "Escalate to a manager or team",
  tagIncident: "Tag as an incident for tracking",
  createTask: "Create a follow-up task",
  sendEmail: "Send an automated email",
  updateOpportunityField: "Update opportunity field values",
  scheduleMeeting: "Schedule a meeting with the contact",
  scheduleQBR: "Schedule a quarterly business review",
  flagRisk: "Flag account as at-risk",
  updateLeadStatus: "Update the lead status",
};
