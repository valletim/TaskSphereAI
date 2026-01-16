import { randomUUID } from "crypto";
import type { 
  Bot, 
  InsertBot, 
  MockCase, 
  RunResult, 
  AuditLog, 
  Stats,
  Workflow,
  ValidationResult 
} from "@shared/schema";
import { ALLOWED_ACTIONS, LEAD_REQUIRED_ACTIONS } from "@shared/schema";

export interface IStorage {
  getStats(): Promise<Stats>;
  getBots(): Promise<Bot[]>;
  getBot(id: string): Promise<Bot | undefined>;
  createBot(bot: InsertBot): Promise<Bot>;
  updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined>;
  deleteBot(id: string): Promise<boolean>;
  duplicateBot(id: string): Promise<Bot | undefined>;
  getMockCases(): Promise<MockCase[]>;
  getRuns(botId?: string): Promise<RunResult[]>;
  createRun(run: Omit<RunResult, "id">): Promise<RunResult>;
  getAuditLogs(botId?: string): Promise<AuditLog[]>;
  createAuditLog(log: Omit<AuditLog, "id">): Promise<AuditLog>;
  translatePrompt(prompt: string): Promise<Workflow>;
  validateWorkflow(workflow: Workflow, userRole: string): Promise<ValidationResult>;
}

export class MemStorage implements IStorage {
  private bots: Map<string, Bot>;
  private runs: Map<string, RunResult>;
  private auditLogs: Map<string, AuditLog>;
  private mockCases: MockCase[];

  constructor() {
    this.bots = new Map();
    this.runs = new Map();
    this.auditLogs = new Map();
    this.mockCases = this.generateMockCases();
    this.seedData();
  }

  private generateMockCases(): MockCase[] {
    const caseTypes = ["Provisioning", "Billing", "Technical", "Access", "Integration"];
    const errorCodes = ["E123", "E456", "E789", "E101", "E202", "E303"];
    const keywords = [
      ["refund delay", "payment"],
      ["LoginAsAdmin failing", "authentication"],
      ["API error", "integration"],
      ["provisioning stuck", "setup"],
      ["billing discrepancy", "invoice"],
      ["access denied", "permissions"]
    ];
    const products = ["LinkedIn Sales Navigator", "LinkedIn Recruiter", "LinkedIn Learning", "LinkedIn Ads", "LinkedIn Premium"];
    const priorities = ["High", "Medium", "Low"];
    const regions = ["AMER", "EMEA", "APAC", "LATAM"];

    const cases: MockCase[] = [];
    for (let i = 1; i <= 30; i++) {
      cases.push({
        caseId: `CASE-${String(i).padStart(5, "0")}`,
        caseType: caseTypes[Math.floor(Math.random() * caseTypes.length)],
        errorCode: errorCodes[Math.floor(Math.random() * errorCodes.length)],
        keywords: keywords[Math.floor(Math.random() * keywords.length)],
        product: products[Math.floor(Math.random() * products.length)],
        priority: priorities[Math.floor(Math.random() * priorities.length)],
        region: regions[Math.floor(Math.random() * regions.length)],
      });
    }
    return cases;
  }

  private seedData() {
    const sampleBot: Bot = {
      id: randomUUID(),
      name: "Provisioning Error Handler",
      description: "When case type is Provisioning and error code is E123, attach KB KB-1001, add internal note, and close the case.",
      workflow: {
        trigger: {
          caseType: "Provisioning",
          errorCode: "E123",
        },
        actions: [
          { type: "attachKB", value: "KB-1001" },
          { type: "addNote", value: "Auto-resolved by bot" },
          { type: "closeCase", value: "Resolved" },
        ],
        safeguards: {
          allowedActions: ["attachKB", "addNote", "closeCase"],
          roleRequired: "Lead",
          maxCasesPerRun: 50,
        },
      },
      status: "active",
      connectors: ["Dynamics", "Salesforce"],
      createdBy: "Lead",
      createdAt: new Date().toISOString(),
    };
    this.bots.set(sampleBot.id, sampleBot);

    this.auditLogs.set(randomUUID(), {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      userRole: "Lead",
      botId: sampleBot.id,
      botName: sampleBot.name,
      action: "bot_created",
      outcome: "Success",
      details: "Initial bot created",
    });
  }

  async getStats(): Promise<Stats> {
    const allBots = Array.from(this.bots.values());
    const allRuns = Array.from(this.runs.values());
    const today = new Date().toDateString();
    const runsToday = allRuns.filter(r => new Date(r.executedAt).toDateString() === today);
    const successfulRuns = runsToday.filter(r => r.status === "success");

    return {
      botsCreated: allBots.length,
      activeBots: allBots.filter(b => b.status === "active").length,
      runsToday: runsToday.length,
      successRate: runsToday.length > 0 ? Math.round((successfulRuns.length / runsToday.length) * 100) : 100,
    };
  }

  async getBots(): Promise<Bot[]> {
    return Array.from(this.bots.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getBot(id: string): Promise<Bot | undefined> {
    return this.bots.get(id);
  }

  async createBot(insertBot: InsertBot): Promise<Bot> {
    const id = randomUUID();
    const bot: Bot = {
      ...insertBot,
      id,
      createdAt: new Date().toISOString(),
    };
    this.bots.set(id, bot);
    return bot;
  }

  async updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined> {
    const bot = this.bots.get(id);
    if (!bot) return undefined;
    const updated = { ...bot, ...updates };
    this.bots.set(id, updated);
    return updated;
  }

  async deleteBot(id: string): Promise<boolean> {
    return this.bots.delete(id);
  }

  async duplicateBot(id: string): Promise<Bot | undefined> {
    const original = this.bots.get(id);
    if (!original) return undefined;
    const newId = randomUUID();
    const duplicate: Bot = {
      ...original,
      id: newId,
      name: `${original.name} (Copy)`,
      status: "draft",
      createdAt: new Date().toISOString(),
    };
    this.bots.set(newId, duplicate);
    return duplicate;
  }

  async getMockCases(): Promise<MockCase[]> {
    return this.mockCases;
  }

  async getRuns(botId?: string): Promise<RunResult[]> {
    const allRuns = Array.from(this.runs.values());
    const filtered = botId ? allRuns.filter(r => r.botId === botId) : allRuns;
    return filtered.sort(
      (a, b) => new Date(b.executedAt).getTime() - new Date(a.executedAt).getTime()
    );
  }

  async createRun(run: Omit<RunResult, "id">): Promise<RunResult> {
    const id = randomUUID();
    const result: RunResult = { ...run, id };
    this.runs.set(id, result);
    return result;
  }

  async getAuditLogs(botId?: string): Promise<AuditLog[]> {
    const allLogs = Array.from(this.auditLogs.values());
    const filtered = botId ? allLogs.filter(l => l.botId === botId) : allLogs;
    return filtered.sort(
      (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );
  }

  async createAuditLog(log: Omit<AuditLog, "id">): Promise<AuditLog> {
    const id = randomUUID();
    const entry: AuditLog = { ...log, id };
    this.auditLogs.set(id, entry);
    return entry;
  }

  async translatePrompt(prompt: string): Promise<Workflow> {
    const lowerPrompt = prompt.toLowerCase();
    
    const trigger: Workflow["trigger"] = {};
    const actions: Workflow["actions"] = [];

    if (lowerPrompt.includes("provisioning")) {
      trigger.caseType = "Provisioning";
    } else if (lowerPrompt.includes("billing")) {
      trigger.caseType = "Billing";
    } else if (lowerPrompt.includes("technical")) {
      trigger.caseType = "Technical";
    }

    const errorMatch = prompt.match(/error\s*code\s*(?:is\s*)?(E\d+)/i);
    if (errorMatch) {
      trigger.errorCode = errorMatch[1];
    }

    const keywordPatterns = ["refund delay", "loginasadmin", "api error", "access denied"];
    const foundKeywords = keywordPatterns.filter(k => lowerPrompt.includes(k.toLowerCase()));
    if (foundKeywords.length > 0) {
      trigger.keywords = foundKeywords;
    }

    const kbMatch = prompt.match(/KB[- ]?(\d+)/gi);
    if (kbMatch) {
      kbMatch.forEach(kb => {
        actions.push({ type: "attachKB", value: kb.replace(/\s/g, "-") });
      });
    }

    if (lowerPrompt.includes("add") && (lowerPrompt.includes("note") || lowerPrompt.includes("internal"))) {
      actions.push({ type: "addNote", value: "Auto-generated note by bot" });
    }

    if (lowerPrompt.includes("assign") && lowerPrompt.includes("queue")) {
      const queueMatch = prompt.match(/(?:to|assign)\s+(\w+)\s+queue/i);
      actions.push({ 
        type: "assignQueue", 
        value: queueMatch ? queueMatch[1] : "Default" 
      });
    }

    if (lowerPrompt.includes("notify") && (lowerPrompt.includes("slack") || lowerPrompt.includes("channel"))) {
      const channelMatch = prompt.match(/#(\w+)/);
      actions.push({ 
        type: "notifyChannel", 
        value: channelMatch ? `#${channelMatch[1]}` : "#general" 
      });
    }

    if (lowerPrompt.includes("close") && lowerPrompt.includes("case")) {
      actions.push({ type: "closeCase", value: "Resolved by automation" });
    }

    if (lowerPrompt.includes("escalate")) {
      const escalateMatch = prompt.match(/escalate\s+to\s+(\w+)/i);
      actions.push({ 
        type: "escalate", 
        value: escalateMatch ? escalateMatch[1] : "Manager" 
      });
    }

    if (lowerPrompt.includes("tag") && lowerPrompt.includes("incident")) {
      actions.push({ type: "tagIncident", value: "incident" });
    }

    if (actions.length === 0) {
      actions.push({ type: "addNote", value: "Case reviewed by automation" });
    }

    const hasIncidentTag = actions.some(a => a.type === "tagIncident");
    const needsLead = actions.some(a => 
      LEAD_REQUIRED_ACTIONS.includes(a.type as any)
    );

    return {
      trigger,
      actions,
      safeguards: {
        allowedActions: [...new Set(actions.map(a => a.type))],
        roleRequired: needsLead ? "Lead" : undefined,
        maxCasesPerRun: 50,
        expirationDate: hasIncidentTag ? 
          new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0] : 
          undefined,
      },
    };
  }

  async validateWorkflow(workflow: Workflow, userRole: string): Promise<ValidationResult> {
    const errors: ValidationResult["errors"] = [];

    for (const action of workflow.actions) {
      if (!ALLOWED_ACTIONS.includes(action.type as any)) {
        errors.push({
          code: "UNKNOWN_ACTION",
          message: `Unknown action type: ${action.type}`,
          severity: "error",
          fix: `Remove or replace with allowed actions: ${ALLOWED_ACTIONS.join(", ")}`,
        });
      }
    }

    const needsLead = workflow.actions.some(a => 
      LEAD_REQUIRED_ACTIONS.includes(a.type as any)
    );
    if (needsLead && userRole !== "Lead") {
      errors.push({
        code: "INSUFFICIENT_ROLE",
        message: `Actions require Lead role: ${LEAD_REQUIRED_ACTIONS.join(", ")}`,
        severity: "error",
        fix: "Request Lead access or remove restricted actions",
      });
    }

    if (workflow.safeguards.maxCasesPerRun > 50) {
      errors.push({
        code: "RATE_LIMIT_EXCEEDED",
        message: `Max cases per run exceeds limit: ${workflow.safeguards.maxCasesPerRun} > 50`,
        severity: "error",
        fix: "Set maxCasesPerRun to 50 or less",
      });
    }

    const hasIncidentTag = workflow.actions.some(a => a.type === "tagIncident");
    if (hasIncidentTag && !workflow.safeguards.expirationDate) {
      errors.push({
        code: "MISSING_EXPIRY",
        message: "Incident bots require an expiration date",
        severity: "error",
        fix: "Add an expirationDate to safeguards",
      });
    }

    if (Object.keys(workflow.trigger).length === 0) {
      errors.push({
        code: "EMPTY_TRIGGER",
        message: "Workflow has no trigger conditions",
        severity: "warning",
        fix: "Add at least one trigger condition (caseType, errorCode, keywords, etc.)",
      });
    }

    return {
      valid: errors.filter(e => e.severity === "error").length === 0,
      errors,
    };
  }
}

export const storage = new MemStorage();
