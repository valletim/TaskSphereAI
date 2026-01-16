import { randomUUID } from "crypto";
import type { 
  Bot, 
  InsertBot, 
  MockCase, 
  MockOpportunity,
  MockLead,
  MockAccount,
  RunResult, 
  AuditLog, 
  Stats,
  Workflow,
  ValidationResult,
  Selector,
  BotTemplate,
  ObjectType
} from "@shared/schema";
import { 
  LEAD_REQUIRED_ACTIONS,
  PRODUCT_FAMILIES,
  ISSUE_TYPES,
  SUB_ISSUE_TYPES,
  CASE_ORIGINS,
  QUEUES,
  SEGMENTS,
  REGIONS,
  PRIORITIES,
  INTENT_LABELS,
  OPPORTUNITY_STAGES,
  RISK_FLAGS,
  LEAD_SOURCES,
  LEAD_STATUSES,
  ACCOUNT_TIERS,
  INDUSTRIES,
  getActionsForObjectType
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
  getMockOpportunities(): Promise<MockOpportunity[]>;
  getMockLeads(): Promise<MockLead[]>;
  getMockAccounts(): Promise<MockAccount[]>;
  getRecordsByObjectType(objectType: ObjectType): Promise<any[]>;
  getFilteredCases(selector: Selector): Promise<{cases: MockCase[], matchDetails: Map<string, string[]>}>;
  getFilteredRecords(selector: Selector, objectType: ObjectType): Promise<{records: any[], matchDetails: Map<string, string[]>}>;
  getRuns(botId?: string): Promise<RunResult[]>;
  createRun(run: Omit<RunResult, "id">): Promise<RunResult>;
  getAuditLogs(botId?: string): Promise<AuditLog[]>;
  createAuditLog(log: Omit<AuditLog, "id">): Promise<AuditLog>;
  translatePrompt(prompt: string, objectType?: ObjectType): Promise<Workflow>;
  validateWorkflow(workflow: Workflow, userRole: string, objectType?: ObjectType): Promise<ValidationResult>;
  getTemplates(): Promise<BotTemplate[]>;
}

export class MemStorage implements IStorage {
  private bots: Map<string, Bot>;
  private runs: Map<string, RunResult>;
  private auditLogs: Map<string, AuditLog>;
  private mockCases: MockCase[];
  private mockOpportunities: MockOpportunity[];
  private mockLeads: MockLead[];
  private mockAccounts: MockAccount[];
  private templates: BotTemplate[];

  constructor() {
    this.bots = new Map();
    this.runs = new Map();
    this.auditLogs = new Map();
    this.mockCases = this.generateMockCases();
    this.mockOpportunities = this.generateMockOpportunities();
    this.mockLeads = this.generateMockLeads();
    this.mockAccounts = this.generateMockAccounts();
    this.templates = this.generateTemplates();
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

  private generateMockOpportunities(): MockOpportunity[] {
    const accountNames = [
      "Acme Corporation", "TechStart Inc", "GlobalFinance Ltd", "MediCare Systems", 
      "RetailMax Group", "EduTech Solutions", "ManufacturePro", "CloudNine Software",
      "DataDriven Analytics", "GreenEnergy Corp", "FoodChain Logistics", "SecureNet Systems"
    ];
    const owners = ["Sarah Johnson", "Mike Chen", "Emily Davis", "James Wilson", "Lisa Brown"];
    const intents = ["Renewal Interest", "Churn Risk", "Expansion", "Support Request"];

    const opportunities: MockOpportunity[] = [];
    for (let i = 1; i <= 35; i++) {
      const renewalDate = new Date();
      renewalDate.setDate(renewalDate.getDate() + Math.floor(Math.random() * 180) - 30);
      
      opportunities.push({
        opportunityId: `OPP-${String(i).padStart(5, "0")}`,
        accountName: accountNames[Math.floor(Math.random() * accountNames.length)],
        owner: owners[Math.floor(Math.random() * owners.length)],
        stage: OPPORTUNITY_STAGES[Math.floor(Math.random() * OPPORTUNITY_STAGES.length)],
        amount: Math.floor(Math.random() * 500000) + 10000,
        renewalDate: renewalDate.toISOString().split("T")[0],
        daysSinceLastActivity: Math.floor(Math.random() * 90),
        riskFlag: RISK_FLAGS[Math.floor(Math.random() * RISK_FLAGS.length)],
        region: REGIONS[Math.floor(Math.random() * REGIONS.length)],
        keywords: ["renewal", "contract", "negotiation", "proposal"].slice(0, Math.floor(Math.random() * 3) + 1),
        detectedIntent: intents[Math.floor(Math.random() * intents.length)],
        intentConfidence: Math.round((0.5 + Math.random() * 0.5) * 100) / 100,
      });
    }
    return opportunities;
  }

  private generateMockLeads(): MockLead[] {
    const names = [
      "John Smith", "Maria Garcia", "Robert Johnson", "Jennifer Lee", "David Brown",
      "Amanda Wilson", "Michael Taylor", "Sarah Anderson", "Christopher Martinez", "Jessica Thomas"
    ];
    const companies = [
      "StartupXYZ", "Enterprise Inc", "SmallBiz Co", "TechGiant LLC", "InnovateNow",
      "FutureTech", "DataMasters", "CloudFirst", "AIVentures", "GrowthHackers"
    ];
    const titles = ["CEO", "VP Sales", "Director of Marketing", "CTO", "Head of HR", "Sales Manager", "Founder"];
    const intents = ["Expansion", "Support Request", "Contract", "Renewal Interest"];

    const leads: MockLead[] = [];
    for (let i = 1; i <= 40; i++) {
      leads.push({
        leadId: `LEAD-${String(i).padStart(5, "0")}`,
        name: names[Math.floor(Math.random() * names.length)],
        company: companies[Math.floor(Math.random() * companies.length)],
        title: titles[Math.floor(Math.random() * titles.length)],
        source: LEAD_SOURCES[Math.floor(Math.random() * LEAD_SOURCES.length)],
        status: LEAD_STATUSES[Math.floor(Math.random() * LEAD_STATUSES.length)],
        lastContactedDays: Math.floor(Math.random() * 30),
        region: REGIONS[Math.floor(Math.random() * REGIONS.length)],
        keywords: ["interested", "demo", "pricing", "competitor"].slice(0, Math.floor(Math.random() * 3) + 1),
        detectedIntent: intents[Math.floor(Math.random() * intents.length)],
        intentConfidence: Math.round((0.5 + Math.random() * 0.5) * 100) / 100,
      });
    }
    return leads;
  }

  private generateMockAccounts(): MockAccount[] {
    const names = [
      "Fortune 500 Corp", "MidMarket Leaders", "SMB Solutions", "Enterprise Partners",
      "Global Innovators", "Regional Champions", "Industry Giants", "Startup Unicorns",
      "Tech Pioneers", "Healthcare Alliance", "Finance United", "Retail Consortium"
    ];
    const intents = ["Churn Risk", "Expansion", "Renewal Interest", "Support Request"];

    const accounts: MockAccount[] = [];
    for (let i = 1; i <= 30; i++) {
      const renewalDate = new Date();
      renewalDate.setDate(renewalDate.getDate() + Math.floor(Math.random() * 365));
      
      accounts.push({
        accountId: `ACCT-${String(i).padStart(5, "0")}`,
        name: names[Math.floor(Math.random() * names.length)],
        tier: ACCOUNT_TIERS[Math.floor(Math.random() * ACCOUNT_TIERS.length)],
        industry: INDUSTRIES[Math.floor(Math.random() * INDUSTRIES.length)],
        healthScore: Math.floor(Math.random() * 100),
        renewalDate: renewalDate.toISOString().split("T")[0],
        region: REGIONS[Math.floor(Math.random() * REGIONS.length)],
        riskFlag: RISK_FLAGS[Math.floor(Math.random() * RISK_FLAGS.length)],
        keywords: ["strategic", "growth", "retention", "expansion"].slice(0, Math.floor(Math.random() * 3) + 1),
        detectedIntent: intents[Math.floor(Math.random() * intents.length)],
        intentConfidence: Math.round((0.5 + Math.random() * 0.5) * 100) / 100,
      });
    }
    return accounts;
  }

  private generateTemplates(): BotTemplate[] {
    return [
      // Support templates
      {
        id: "template-bug-mitigation",
        name: "Bug Mitigation Bot",
        description: "Automatically attach KB articles and add notes when specific bugs are detected in support cases.",
        role: "Support",
        objectType: "Case",
        icon: "Bug",
        defaultSelector: {
          mode: "keywords",
          keywords: { include: ["bug", "error", "crash"], exclude: [], matchType: "contains", operator: "OR" },
        },
        defaultWorkflow: {
          trigger: { caseType: "Technical", keywords: ["bug", "error"] },
          actions: [
            { type: "attachKB", value: "KB-BUG-001" },
            { type: "addNote", value: "Bug detected - KB article attached" },
            { type: "assignQueue", value: "Technical" }
          ],
          safeguards: { allowedActions: ["attachKB", "addNote", "assignQueue"], maxCasesPerRun: 50 }
        }
      },
      {
        id: "template-bulk-remediation",
        name: "Bulk Case Remediation Bot",
        description: "Process and resolve multiple similar cases in bulk with standardized responses.",
        role: "Support",
        objectType: "Case",
        icon: "Layers",
        defaultSelector: {
          mode: "categorization",
          categorization: { issueType: ["Provisioning"], priority: ["P2", "P3"], operator: "AND" },
        },
        defaultWorkflow: {
          trigger: { caseType: "Provisioning" },
          actions: [
            { type: "addNote", value: "Bulk remediation applied" },
            { type: "closeCase", value: "Resolved via bulk remediation" }
          ],
          safeguards: { allowedActions: ["addNote", "closeCase"], roleRequired: "Lead", maxCasesPerRun: 50 }
        }
      },
      // Sales templates
      {
        id: "template-renewal-risk",
        name: "Renewal Risk Tracker Bot",
        description: "Monitor opportunities nearing renewal with low engagement and flag for follow-up.",
        role: "Sales",
        objectType: "Opportunity",
        icon: "AlertTriangle",
        defaultSelector: {
          mode: "categorization",
          categorization: { riskFlag: ["High", "Critical"], stage: ["Negotiation"], operator: "AND" },
        },
        defaultWorkflow: {
          trigger: { riskFlag: "High", daysInactive: 14 },
          actions: [
            { type: "createTask", value: "Urgent: Follow up on at-risk renewal" },
            { type: "notifyChannel", value: "#sales-alerts" }
          ],
          safeguards: { allowedActions: ["createTask", "notifyChannel"], maxCasesPerRun: 50 }
        }
      },
      {
        id: "template-no-activity",
        name: "No-Activity Follow-Up Bot",
        description: "Automatically create tasks for opportunities with no recent activity.",
        role: "Sales",
        objectType: "Opportunity",
        icon: "Clock",
        defaultSelector: {
          mode: "categorization",
          categorization: { daysSinceActivityRange: ["15-30 days", "31-60 days"], operator: "OR" },
        },
        defaultWorkflow: {
          trigger: { daysInactive: 21 },
          actions: [
            { type: "createTask", value: "Follow up - no activity in 21 days" },
            { type: "sendEmail", value: "Checking in on our conversation" }
          ],
          safeguards: { allowedActions: ["createTask", "sendEmail"], maxCasesPerRun: 50 }
        }
      },
      // CSM templates
      {
        id: "template-health-drop",
        name: "Health Score Drop Escalation Bot",
        description: "Escalate accounts when health score drops below threshold.",
        role: "CSM",
        objectType: "Account",
        icon: "TrendingDown",
        defaultSelector: {
          mode: "categorization",
          categorization: { healthScoreRange: ["0-20 (Critical)", "21-40 (At Risk)"], operator: "OR" },
        },
        defaultWorkflow: {
          trigger: { healthScore: "critical" },
          actions: [
            { type: "flagRisk", value: "Health score below threshold" },
            { type: "createTask", value: "Schedule urgent health review" },
            { type: "notifyChannel", value: "#csm-alerts" }
          ],
          safeguards: { allowedActions: ["flagRisk", "createTask", "notifyChannel"], maxCasesPerRun: 50 }
        }
      },
      {
        id: "template-qbr-scheduler",
        name: "Renewal + QBR Scheduler Bot",
        description: "Automatically schedule QBRs for accounts approaching renewal.",
        role: "CSM",
        objectType: "Account",
        icon: "Calendar",
        defaultSelector: {
          mode: "intent",
          intent: { label: "Renewal Interest", minConfidence: 0.7 },
        },
        defaultWorkflow: {
          trigger: {},
          actions: [
            { type: "scheduleQBR", value: "Pre-renewal quarterly business review" },
            { type: "sendEmail", value: "QBR invitation for upcoming renewal" }
          ],
          safeguards: { allowedActions: ["scheduleQBR", "sendEmail"], maxCasesPerRun: 50 }
        }
      },
      // SDR templates
      {
        id: "template-new-lead",
        name: "New Lead Follow-Up Bot",
        description: "Automatically reach out to new leads within 24 hours.",
        role: "SDR",
        objectType: "Lead",
        icon: "UserPlus",
        defaultSelector: {
          mode: "categorization",
          categorization: { status: ["New"], lastContactedDaysRange: ["Today", "1-2 days"], operator: "AND" },
        },
        defaultWorkflow: {
          trigger: { status: "New" },
          actions: [
            { type: "sendEmail", value: "Welcome! Let's schedule a quick call" },
            { type: "createTask", value: "Follow up with new lead" }
          ],
          safeguards: { allowedActions: ["sendEmail", "createTask"], maxCasesPerRun: 50 }
        }
      },
      {
        id: "template-no-reply",
        name: "No Reply in 48 Hours Bot",
        description: "Re-engage leads who haven't responded in 48 hours.",
        role: "SDR",
        objectType: "Lead",
        icon: "MessageCircle",
        defaultSelector: {
          mode: "categorization",
          categorization: { status: ["Contacted"], lastContactedDaysRange: ["3-7 days"], operator: "AND" },
        },
        defaultWorkflow: {
          trigger: {},
          actions: [
            { type: "sendEmail", value: "Just following up on my previous message" },
            { type: "updateLeadStatus", value: "Nurturing" }
          ],
          safeguards: { allowedActions: ["sendEmail", "updateLeadStatus"], maxCasesPerRun: 50 }
        }
      }
    ];
  }

  private seedData() {
    const sampleBot: Bot = {
      id: randomUUID(),
      name: "Provisioning Error Handler",
      description: "When case type is Provisioning and error code is E123, attach KB KB-1001, add internal note, and close the case.",
      scope: { role: "Support", objectType: "Case" },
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
      botRole: "Support",
      objectType: "Case",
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

  async getMockOpportunities(): Promise<MockOpportunity[]> {
    return this.mockOpportunities;
  }

  async getMockLeads(): Promise<MockLead[]> {
    return this.mockLeads;
  }

  async getMockAccounts(): Promise<MockAccount[]> {
    return this.mockAccounts;
  }

  async getRecordsByObjectType(objectType: ObjectType): Promise<any[]> {
    switch (objectType) {
      case "Case": return this.mockCases;
      case "Opportunity": return this.mockOpportunities;
      case "Lead": return this.mockLeads;
      case "Account": return this.mockAccounts;
      default: return this.mockCases;
    }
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
          keywordsMatch = this.matchKeywordsCase(c, selector.keywords, rules);
        }
      }

      if (selector.mode === "categorization" || selector.mode === "combined") {
        if (selector.categorization) {
          categorizationMatch = this.matchCategorizationCase(c, selector.categorization, rules);
        }
      }

      if (selector.mode === "intent" || selector.mode === "combined") {
        if (selector.intent && selector.intent.label) {
          intentMatch = this.matchIntentGeneric(c.detectedIntent, c.intentConfidence, selector.intent, rules);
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

  async getFilteredRecords(selector: Selector, objectType: ObjectType): Promise<{records: any[], matchDetails: Map<string, string[]>}> {
    const records = await this.getRecordsByObjectType(objectType);
    const matchDetails = new Map<string, string[]>();

    const filteredRecords = records.filter(record => {
      const rules: string[] = [];
      let keywordsMatch = true;
      let categorizationMatch = true;
      let intentMatch = true;

      const recordId = this.getRecordId(record, objectType);
      const searchText = this.getSearchText(record, objectType);
      const detectedIntent = record.detectedIntent || "";
      const intentConfidence = record.intentConfidence || 0;

      if (selector.mode === "keywords" || selector.mode === "combined") {
        if (selector.keywords) {
          keywordsMatch = this.matchKeywordsGeneric(searchText, selector.keywords, rules);
        }
      }

      if (selector.mode === "categorization" || selector.mode === "combined") {
        if (selector.categorization) {
          categorizationMatch = this.matchCategorizationGeneric(record, objectType, selector.categorization, rules);
        }
      }

      if (selector.mode === "intent" || selector.mode === "combined") {
        if (selector.intent && selector.intent.label) {
          intentMatch = this.matchIntentGeneric(detectedIntent, intentConfidence, selector.intent, rules);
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
        matchDetails.set(recordId, rules);
      }

      return matches;
    });

    return { records: filteredRecords, matchDetails };
  }

  private getRecordId(record: any, objectType: ObjectType): string {
    switch (objectType) {
      case "Case": return record.caseId;
      case "Opportunity": return record.opportunityId;
      case "Lead": return record.leadId;
      case "Account": return record.accountId;
      default: return record.caseId || record.id;
    }
  }

  private getSearchText(record: any, objectType: ObjectType): string {
    switch (objectType) {
      case "Case": return `${record.subject} ${record.description}`.toLowerCase();
      case "Opportunity": return `${record.accountName} ${record.owner}`.toLowerCase();
      case "Lead": return `${record.name} ${record.company} ${record.title}`.toLowerCase();
      case "Account": return `${record.name} ${record.industry}`.toLowerCase();
      default: return "";
    }
  }

  private matchKeywordsCase(c: MockCase, kw: NonNullable<Selector["keywords"]>, rules: string[]): boolean {
    const searchText = `${c.subject} ${c.description}`.toLowerCase();
    return this.matchKeywordsGeneric(searchText, kw, rules);
  }

  private matchKeywordsGeneric(searchText: string, kw: NonNullable<Selector["keywords"]>, rules: string[]): boolean {
    const lowerSearchText = searchText.toLowerCase();
    
    const includeMatches = kw.include.length === 0 || kw.include.some(keyword => {
      const lowerKeyword = keyword.toLowerCase();
      if (kw.matchType === "exact") {
        return lowerSearchText.split(/\s+/).includes(lowerKeyword);
      } else if (kw.matchType === "startsWith") {
        return lowerSearchText.split(/\s+/).some(word => word.startsWith(lowerKeyword));
      }
      return lowerSearchText.includes(lowerKeyword);
    });

    const excludeMatches = kw.exclude.length > 0 && kw.exclude.some(keyword => {
      const lowerKeyword = keyword.toLowerCase();
      return lowerSearchText.includes(lowerKeyword);
    });

    if (includeMatches && !excludeMatches) {
      rules.push("keywords");
      return true;
    }
    return kw.include.length === 0 && kw.exclude.length === 0;
  }

  private matchCategorizationCase(c: MockCase, cat: NonNullable<Selector["categorization"]>, rules: string[]): boolean {
    const checks: boolean[] = [];

    if (cat.productFamily && cat.productFamily.length > 0) {
      checks.push(cat.productFamily.includes(c.productFamily));
    }
    if (cat.issueType && cat.issueType.length > 0) {
      checks.push(cat.issueType.includes(c.issueType));
    }
    if (cat.subIssueType && cat.subIssueType.length > 0) {
      checks.push(cat.subIssueType.includes(c.subIssueType));
    }
    if (cat.caseOrigin && cat.caseOrigin.length > 0) {
      checks.push(cat.caseOrigin.includes(c.caseOrigin));
    }
    if (cat.queue && cat.queue.length > 0) {
      checks.push(cat.queue.includes(c.queue));
    }
    if (cat.segment && cat.segment.length > 0) {
      checks.push(cat.segment.includes(c.segment));
    }
    if (cat.region && cat.region.length > 0) {
      checks.push(cat.region.includes(c.region));
    }
    if (cat.priority && cat.priority.length > 0) {
      checks.push(cat.priority.includes(c.priority));
    }

    if (checks.length === 0) return true;

    const matches = cat.operator === "AND" ? checks.every(Boolean) : checks.some(Boolean);
    if (matches) {
      rules.push("categorization");
    }
    return matches;
  }

  private matchCategorizationGeneric(record: any, objectType: ObjectType, cat: NonNullable<Selector["categorization"]>, rules: string[]): boolean {
    const checks: boolean[] = [];

    // Common fields
    if (cat.region && cat.region.length > 0 && record.region) {
      checks.push(cat.region.includes(record.region));
    }

    // Object-type specific fields
    if (objectType === "Case") {
      if (cat.productFamily && cat.productFamily.length > 0) checks.push(cat.productFamily.includes(record.productFamily));
      if (cat.issueType && cat.issueType.length > 0) checks.push(cat.issueType.includes(record.issueType));
      if (cat.priority && cat.priority.length > 0) checks.push(cat.priority.includes(record.priority));
      if (cat.queue && cat.queue.length > 0) checks.push(cat.queue.includes(record.queue));
    } else if (objectType === "Opportunity") {
      if (cat.stage && cat.stage.length > 0) checks.push(cat.stage.includes(record.stage));
      if (cat.riskFlag && cat.riskFlag.length > 0) checks.push(cat.riskFlag.includes(record.riskFlag));
      if (cat.owner && cat.owner.length > 0) checks.push(cat.owner.includes(record.owner));
    } else if (objectType === "Lead") {
      if (cat.source && cat.source.length > 0) checks.push(cat.source.includes(record.source));
      if (cat.status && cat.status.length > 0) checks.push(cat.status.includes(record.status));
    } else if (objectType === "Account") {
      if (cat.tier && cat.tier.length > 0) checks.push(cat.tier.includes(record.tier));
      if (cat.industry && cat.industry.length > 0) checks.push(cat.industry.includes(record.industry));
      if (cat.riskFlag && cat.riskFlag.length > 0) checks.push(cat.riskFlag.includes(record.riskFlag));
    }

    if (checks.length === 0) return true;

    const matches = cat.operator === "AND" ? checks.every(Boolean) : checks.some(Boolean);
    if (matches) {
      rules.push("categorization");
    }
    return matches;
  }

  private matchIntentGeneric(detectedIntent: string, confidence: number, intent: NonNullable<Selector["intent"]>, rules: string[]): boolean {
    if (!intent.label) return true;
    
    const matches = detectedIntent === intent.label && confidence >= intent.minConfidence;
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

  async getTemplates(): Promise<BotTemplate[]> {
    return this.templates;
  }

  async translatePrompt(prompt: string, objectType: ObjectType = "Case"): Promise<Workflow> {
    const lowerPrompt = prompt.toLowerCase();
    
    const trigger: Workflow["trigger"] = {};
    const actions: Workflow["actions"] = [];
    const allowedActions = getActionsForObjectType(objectType);

    // Case-specific triggers
    if (objectType === "Case") {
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
    }

    // Opportunity-specific triggers
    if (objectType === "Opportunity") {
      if (lowerPrompt.includes("risk") || lowerPrompt.includes("at-risk")) {
        trigger.riskFlag = "High";
      }
      if (lowerPrompt.includes("no activity") || lowerPrompt.includes("inactive")) {
        trigger.daysInactive = 14;
      }
    }

    // Lead-specific triggers
    if (objectType === "Lead") {
      if (lowerPrompt.includes("new lead")) {
        trigger.status = "New";
      }
    }

    // Account-specific triggers
    if (objectType === "Account") {
      if (lowerPrompt.includes("health") && lowerPrompt.includes("drop")) {
        trigger.healthScore = "critical";
      }
    }

    // Parse actions based on object type
    if (allowedActions.includes("attachKB")) {
      const kbMatch = prompt.match(/KB[- ]?(\d+)/gi);
      if (kbMatch) {
        kbMatch.forEach(kb => {
          actions.push({ type: "attachKB", value: kb.replace(/\s/g, "-") });
        });
      }
    }

    if (allowedActions.includes("addNote")) {
      if (lowerPrompt.includes("add") && (lowerPrompt.includes("note") || lowerPrompt.includes("internal"))) {
        actions.push({ type: "addNote", value: "Auto-generated note by bot" });
      }
    }

    if (allowedActions.includes("assignQueue")) {
      if (lowerPrompt.includes("assign") && lowerPrompt.includes("queue")) {
        const queueMatch = prompt.match(/(?:to|assign)\s+(\w+)\s+queue/i);
        actions.push({ type: "assignQueue", value: queueMatch ? queueMatch[1] : "Default" });
      }
    }

    if (allowedActions.includes("notifyChannel")) {
      if (lowerPrompt.includes("notify") && (lowerPrompt.includes("slack") || lowerPrompt.includes("channel"))) {
        const channelMatch = prompt.match(/#(\w+)/);
        actions.push({ type: "notifyChannel", value: channelMatch ? `#${channelMatch[1]}` : "#general" });
      }
    }

    if (allowedActions.includes("closeCase")) {
      if (lowerPrompt.includes("close") && lowerPrompt.includes("case")) {
        actions.push({ type: "closeCase", value: "Resolved by automation" });
      }
    }

    if (allowedActions.includes("escalate")) {
      if (lowerPrompt.includes("escalate")) {
        const escalateMatch = prompt.match(/escalate\s+to\s+(\w+)/i);
        actions.push({ type: "escalate", value: escalateMatch ? escalateMatch[1] : "Manager" });
      }
    }

    if (allowedActions.includes("tagIncident")) {
      if (lowerPrompt.includes("tag") && lowerPrompt.includes("incident")) {
        actions.push({ type: "tagIncident", value: "incident" });
      }
    }

    if (allowedActions.includes("createTask")) {
      if (lowerPrompt.includes("task") || lowerPrompt.includes("follow up") || lowerPrompt.includes("follow-up")) {
        actions.push({ type: "createTask", value: "Follow-up task created by bot" });
      }
    }

    if (allowedActions.includes("sendEmail")) {
      if (lowerPrompt.includes("email") || lowerPrompt.includes("send")) {
        actions.push({ type: "sendEmail", value: "Automated email sent" });
      }
    }

    if (allowedActions.includes("scheduleMeeting")) {
      if (lowerPrompt.includes("meeting") || lowerPrompt.includes("schedule")) {
        actions.push({ type: "scheduleMeeting", value: "Meeting scheduled" });
      }
    }

    if (allowedActions.includes("scheduleQBR")) {
      if (lowerPrompt.includes("qbr") || lowerPrompt.includes("quarterly")) {
        actions.push({ type: "scheduleQBR", value: "QBR scheduled" });
      }
    }

    if (allowedActions.includes("flagRisk")) {
      if (lowerPrompt.includes("flag") && lowerPrompt.includes("risk")) {
        actions.push({ type: "flagRisk", value: "Flagged as at-risk" });
      }
    }

    if (allowedActions.includes("updateLeadStatus")) {
      if (lowerPrompt.includes("update") && lowerPrompt.includes("status")) {
        actions.push({ type: "updateLeadStatus", value: "Contacted" });
      }
    }

    if (allowedActions.includes("updateOpportunityField")) {
      if (lowerPrompt.includes("update") && lowerPrompt.includes("opportunity")) {
        actions.push({ type: "updateOpportunityField", value: "Stage updated" });
      }
    }

    // Default action if none found
    if (actions.length === 0) {
      if (allowedActions.includes("addNote")) {
        actions.push({ type: "addNote", value: "Record reviewed by automation" });
      } else if (allowedActions.includes("createTask")) {
        actions.push({ type: "createTask", value: "Task created by automation" });
      }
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

  async validateWorkflow(workflow: Workflow, userRole: string, objectType: ObjectType = "Case"): Promise<ValidationResult> {
    const errors: ValidationResult["errors"] = [];
    const allowedActions = getActionsForObjectType(objectType);

    for (const action of workflow.actions) {
      if (!allowedActions.includes(action.type)) {
        errors.push({
          code: "INVALID_ACTION_FOR_TYPE",
          message: `Action "${action.type}" is not allowed for ${objectType} object type`,
          severity: "error",
          fix: `Use one of the allowed actions: ${allowedActions.join(", ")}`,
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
        message: `Max records per run exceeds limit: ${workflow.safeguards.maxCasesPerRun} > 50`,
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
        fix: "Add at least one trigger condition",
      });
    }

    return {
      valid: errors.filter(e => e.severity === "error").length === 0,
      errors,
    };
  }
}

export const storage = new MemStorage();
