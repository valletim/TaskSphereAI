import { z } from "zod";

// Workflow trigger conditions
export const triggerSchema = z.object({
  caseType: z.string().optional(),
  errorCode: z.string().optional(),
  keywords: z.array(z.string()).optional(),
  product: z.string().optional(),
  priority: z.string().optional(),
  region: z.string().optional(),
});

// Workflow actions
export const actionSchema = z.object({
  type: z.enum([
    "attachKB",
    "addNote",
    "assignQueue",
    "notifyChannel",
    "closeCase",
    "escalate",
    "tagIncident",
  ]),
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

// Bot schema
export const botSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  workflow: workflowSchema,
  status: z.enum(["draft", "active", "inactive"]),
  connectors: z.array(z.string()),
  createdBy: z.string(),
  createdAt: z.string(),
  expiresAt: z.string().optional(),
});

export const insertBotSchema = botSchema.omit({ id: true, createdAt: true });

// Mock case for simulation
export const mockCaseSchema = z.object({
  caseId: z.string(),
  caseType: z.string(),
  errorCode: z.string(),
  keywords: z.array(z.string()),
  product: z.string(),
  priority: z.string(),
  region: z.string(),
});

// Run result
export const runResultSchema = z.object({
  id: z.string(),
  botId: z.string(),
  botName: z.string(),
  executedAt: z.string(),
  totalCases: z.number(),
  matchedCases: z.number(),
  actionsExecuted: z.number(),
  blockedActions: z.number(),
  status: z.enum(["success", "partial", "failed"]),
  details: z.array(z.object({
    caseId: z.string(),
    matched: z.boolean(),
    actionsApplied: z.array(z.string()),
    blocked: z.array(z.string()).optional(),
  })),
});

// Audit log entry
export const auditLogSchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  userRole: z.string(),
  botId: z.string().optional(),
  botName: z.string().optional(),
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
export type Trigger = z.infer<typeof triggerSchema>;
export type Action = z.infer<typeof actionSchema>;
export type Safeguards = z.infer<typeof safeguardsSchema>;
export type Workflow = z.infer<typeof workflowSchema>;
export type Bot = z.infer<typeof botSchema>;
export type InsertBot = z.infer<typeof insertBotSchema>;
export type MockCase = z.infer<typeof mockCaseSchema>;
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

// Allowed actions whitelist
export const ALLOWED_ACTIONS = [
  "attachKB",
  "addNote",
  "assignQueue",
  "notifyChannel",
  "closeCase",
  "escalate",
  "tagIncident",
] as const;

// Actions requiring Lead role
export const LEAD_REQUIRED_ACTIONS = ["closeCase", "escalate"] as const;
