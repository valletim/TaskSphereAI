import { randomUUID } from "crypto";
import type { 
  Bot, 
  InsertBot, 
  MockCase, 
  RunResult, 
  AuditLog, 
  Stats,
  Workflow,
  ValidationResult,
  Selector
} from "@shared/schema";
import { 
  ALLOWED_ACTIONS, 
  LEAD_REQUIRED_ACTIONS,
  PRODUCT_FAMILIES,
  ISSUE_TYPES,
  SUB_ISSUE_TYPES,
  CASE_ORIGINS,
  QUEUES,
  SEGMENTS,
  REGIONS,
  PRIORITIES,
  INTENT_LABELS
} from "@shared/schema";

export interface IStorage {
  getStats(): Promise<Stats>;
  getBots(): Promise<Bot[]>;
  getBot(id: string): Promise<Bot | undefined>;
  createBot(bot: InsertBot): Promise<Bot>;
  updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined>;
  deleteBot(id: string): Promise<boolean>;
  duplicateBot(id: string): Promise<Bot | undefined>;
  getMockCases(): Promise<MockCase[]>;
  getFilteredCases(selector: Selector): Promise<{cases: MockCase[], matchDetails: Map<string, string[]>}>;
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
    const subjects = [
      "Refund delay for subscription",
      "LoginAsAdmin failing for new user",
      "API integration error with CRM",
      "Provisioning stuck at 50%",
      "Billing discrepancy on invoice",
      "Access denied to admin panel",
      "Job posting not visible",
      "Contract renewal question",
      "Unable to sync contacts",
      "Performance issues with dashboard"
    ];
    
    const descriptions = [
      "Customer reports waiting over 30 days for refund processing. Payment was cancelled but no refund issued.",
      "User cannot access LoginAsAdmin feature despite having proper permissions. Error code E123 displayed.",
      "API calls returning 500 errors when syncing data to Salesforce. Started after recent update.",
      "Account provisioning process stuck. Progress bar shows 50% for over 24 hours.",
      "Invoice shows charges for cancelled subscription. Customer requesting immediate correction.",
      "Admin user locked out after password reset. Access denied error on all admin pages.",
      "Job posting created 3 days ago not appearing in search results. Urgent hiring need.",
      "Enterprise contract expiring in 30 days. Customer wants to discuss renewal terms.",
      "Contact sync between CRM and LinkedIn failing silently. No error messages shown.",
      "Dashboard loading time exceeds 30 seconds. Multiple users reporting same issue."
    ];

    const caseTypes = ["Provisioning", "Billing", "Technical", "Access", "Integration"];
    const errorCodes = ["E123", "E456", "E789", "E101", "E202", "E303"];
    const keywordSets = [
      ["refund delay", "payment", "billing"],
      ["LoginAsAdmin failing", "authentication", "access"],
      ["API error", "integration", "sync"],
      ["provisioning stuck", "setup", "onboarding"],
      ["billing discrepancy", "invoice", "charges"],
      ["access denied", "permissions", "login"]
    ];
    const products = ["LinkedIn Sales Navigator", "LinkedIn Recruiter", "LinkedIn Learning", "LinkedIn Ads", "LinkedIn Premium"];

    const cases: MockCase[] = [];
    for (let i = 1; i <= 30; i++) {
      const idx = (i - 1) % 10;
      cases.push({
        caseId: `CASE-${String(i).padStart(5, "0")}`,
        subject: subjects[idx],
        description: descriptions[idx],
        caseType: caseTypes[Math.floor(Math.random() * caseTypes.length)],
        errorCode: errorCodes[Math.floor(Math.random() * errorCodes.length)],
        keywords: keywordSets[Math.floor(Math.random() * keywordSets.length)],
        product: products[Math.floor(Math.random() * products.length)],
        priority: PRIORITIES[Math.floor(Math.random() * PRIORITIES.length)],
        region: REGIONS[Math.floor(Math.random() * REGIONS.length)],
        productFamily: PRODUCT_FAMILIES[Math.floor(Math.random() * PRODUCT_FAMILIES.length)],
        issueType: ISSUE_TYPES[Math.floor(Math.random() * ISSUE_TYPES.length)],
        subIssueType: SUB_ISSUE_TYPES[Math.floor(Math.random() * SUB_ISSUE_TYPES.length)],
        caseOrigin: CASE_ORIGINS[Math.floor(Math.random() * CASE_ORIGINS.length)],
        queue: QUEUES[Math.floor(Math.random() * QUEUES.length)],
        segment: SEGMENTS[Math.floor(Math.random() * SEGMENTS.length)],
        detectedIntent: INTENT_LABELS[Math.floor(Math.random() * INTENT_LABELS.length)],
        intentConfidence: Math.round((0.5 + Math.random() * 0.5) * 100) / 100,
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
      selector: {
        mode: "combined",
        keywords: {
          include: ["provisioning", "setup"],
          exclude: ["test"],
          matchType: "contains",
          operator: "OR",
        },
        categorization: {
          productFamily: [],
          issueType: ["Provisioning"],
          subIssueType: [],
          caseOrigin: [],
          queue: [],
          segment: [],
          region: [],
          priority: ["P0", "P1"],
          operator: "AND",
        },
      },
      status: "active",
      connectors: ["Dynamics", "Salesforce"],
      createdBy: "Lead",
      createdAt: new Date().toISOString(),
      version: 1,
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
      version: 1,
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
      version: 1,
    };
    this.bots.set(id, bot);
    return bot;
  }

  async updateBot(id: string, updates: Partial<Bot>): Promise<Bot | undefined> {
    const bot = this.bots.get(id);
    if (!bot) return undefined;
    
    const newVersion = (bot.version || 1) + 1;
    const updated: Bot = { 
      ...bot, 
      ...updates, 
      version: newVersion,
      updatedAt: new Date().toISOString(),
    };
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
      version: 1,
    };
    this.bots.set(newId, duplicate);
    return duplicate;
  }

  async getMockCases(): Promise<MockCase[]> {
    return this.mockCases;
  }

  async getFilteredCases(selector: Selector): Promise<{cases: MockCase[], matchDetails: Map<string, string[]>}> {
    const matchDetails = new Map<string, string[]>();
    
    const filteredCases = this.mockCases.filter(c => {
      const rules: string[] = [];
      let keywordsMatch = true;
      let categorizationMatch = true;
      let intentMatch = true;

      if (selector.mode === "keywords" || selector.mode === "combined") {
        if (selector.keywords) {
          keywordsMatch = this.matchKeywords(c, selector.keywords, rules);
        }
      }

      if (selector.mode === "categorization" || selector.mode === "combined") {
        if (selector.categorization) {
          categorizationMatch = this.matchCategorization(c, selector.categorization, rules);
        }
      }

      if (selector.mode === "intent" || selector.mode === "combined") {
        if (selector.intent && selector.intent.label) {
          intentMatch = this.matchIntent(c, selector.intent, rules);
        }
      }

      let matches = false;
      if (selector.mode === "keywords") {
        matches = keywordsMatch;
      } else if (selector.mode === "categorization") {
        matches = categorizationMatch;
      } else if (selector.mode === "intent") {
        matches = intentMatch;
      } else if (selector.mode === "combined") {
        matches = keywordsMatch || categorizationMatch || intentMatch;
      }

      if (matches && rules.length > 0) {
        matchDetails.set(c.caseId, rules);
      }

      return matches;
    });

    return { cases: filteredCases, matchDetails };
  }

  private matchKeywords(c: MockCase, kw: NonNullable<Selector["keywords"]>, rules: string[]): boolean {
    const searchText = `${c.subject} ${c.description}`.toLowerCase();
    
    const includeMatches = kw.include.length === 0 || kw.include.some(keyword => {
      const lowerKeyword = keyword.toLowerCase();
      if (kw.matchType === "exact") {
        return searchText.split(/\s+/).includes(lowerKeyword);
      } else if (kw.matchType === "startsWith") {
        return searchText.split(/\s+/).some(word => word.startsWith(lowerKeyword));
      }
      return searchText.includes(lowerKeyword);
    });

    const excludeMatches = kw.exclude.length > 0 && kw.exclude.some(keyword => {
      const lowerKeyword = keyword.toLowerCase();
      return searchText.includes(lowerKeyword);
    });

    if (includeMatches && !excludeMatches) {
      rules.push("keywords");
      return true;
    }
    return kw.include.length === 0 && kw.exclude.length === 0;
  }

  private matchCategorization(c: MockCase, cat: NonNullable<Selector["categorization"]>, rules: string[]): boolean {
    const checks: boolean[] = [];

    if (cat.productFamily.length > 0) {
      checks.push(cat.productFamily.includes(c.productFamily));
    }
    if (cat.issueType.length > 0) {
      checks.push(cat.issueType.includes(c.issueType));
    }
    if (cat.subIssueType.length > 0) {
      checks.push(cat.subIssueType.includes(c.subIssueType));
    }
    if (cat.caseOrigin.length > 0) {
      checks.push(cat.caseOrigin.includes(c.caseOrigin));
    }
    if (cat.queue.length > 0) {
      checks.push(cat.queue.includes(c.queue));
    }
    if (cat.segment.length > 0) {
      checks.push(cat.segment.includes(c.segment));
    }
    if (cat.region.length > 0) {
      checks.push(cat.region.includes(c.region));
    }
    if (cat.priority.length > 0) {
      checks.push(cat.priority.includes(c.priority));
    }

    if (checks.length === 0) return true;

    const matches = cat.operator === "AND" ? checks.every(Boolean) : checks.some(Boolean);
    if (matches) {
      rules.push("categorization");
    }
    return matches;
  }

  private matchIntent(c: MockCase, intent: NonNullable<Selector["intent"]>, rules: string[]): boolean {
    if (!intent.label) return true;
    
    const matches = c.detectedIntent === intent.label && c.intentConfidence >= intent.minConfidence;
    if (matches) {
      rules.push("intent");
    }
    return matches;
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
      LEAD_REQUIRED_ACTIONS.includes(a.type as typeof LEAD_REQUIRED_ACTIONS[number])
    );

    return {
      trigger,
      actions,
      safeguards: {
        allowedActions: Array.from(new Set(actions.map(a => a.type))),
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
      if (!ALLOWED_ACTIONS.includes(action.type as typeof ALLOWED_ACTIONS[number])) {
        errors.push({
          code: "UNKNOWN_ACTION",
          message: `Unknown action type: ${action.type}`,
          severity: "error",
          fix: `Remove or replace with allowed actions: ${ALLOWED_ACTIONS.join(", ")}`,
        });
      }
    }

    const needsLead = workflow.actions.some(a => 
      LEAD_REQUIRED_ACTIONS.includes(a.type as typeof LEAD_REQUIRED_ACTIONS[number])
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
