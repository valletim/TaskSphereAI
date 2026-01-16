import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBotSchema, workflowSchema, selectorSchema, botSchema, OBJECT_TYPES, type ObjectType } from "@shared/schema";
import { z } from "zod";

const updateBotSchema = botSchema.partial().omit({ id: true, createdAt: true, version: true });

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  
  app.get("/api/stats", async (req, res) => {
    try {
      const stats = await storage.getStats();
      res.json(stats);
    } catch (error) {
      res.status(500).json({ error: "Failed to get stats" });
    }
  });

  app.get("/api/bots", async (req, res) => {
    try {
      const bots = await storage.getBots();
      res.json(bots);
    } catch (error) {
      res.status(500).json({ error: "Failed to get bots" });
    }
  });

  app.get("/api/bots/:id", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      res.json(bot);
    } catch (error) {
      res.status(500).json({ error: "Failed to get bot" });
    }
  });

  app.post("/api/bots", async (req, res) => {
    try {
      const parsed = insertBotSchema.parse(req.body);
      const bot = await storage.createBot(parsed);
      
      await storage.createAuditLog({
        timestamp: new Date().toISOString(),
        userRole: parsed.createdBy,
        botId: bot.id,
        botName: bot.name,
        botRole: bot.scope?.role || "Support",
        objectType: bot.scope?.objectType || "Case",
        action: "bot_created",
        outcome: "Success",
        details: `Bot "${bot.name}" created for ${bot.scope?.role || "Support"} / ${bot.scope?.objectType || "Case"}`,
        version: 1,
      });
      
      res.status(201).json(bot);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ error: error.errors });
      }
      res.status(500).json({ error: "Failed to create bot" });
    }
  });

  app.patch("/api/bots/:id", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      const updates = req.body;
      const updated = await storage.updateBot(req.params.id, updates);
      
      if (updates.status && updates.status !== bot.status) {
        const action = updates.status === "active" ? "bot_activated" : "bot_deactivated";
        await storage.createAuditLog({
          timestamp: new Date().toISOString(),
          userRole: bot.createdBy,
          botId: bot.id,
          botName: bot.name,
          action,
          outcome: "Success",
          details: `Bot status changed to ${updates.status}`,
          version: updated?.version,
        });
      }
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update bot" });
    }
  });

  app.put("/api/bots/:id", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      const parsed = updateBotSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      
      const updates = parsed.data;
      const updated = await storage.updateBot(req.params.id, updates);
      
      const changedFields: string[] = [];
      if (updates.name && updates.name !== bot.name) changedFields.push("name");
      if (updates.description && updates.description !== bot.description) changedFields.push("description");
      if (updates.workflow) changedFields.push("workflow");
      if (updates.selector) changedFields.push("selector");
      if (updates.connectors) changedFields.push("connectors");
      if (updates.expiresAt) changedFields.push("expiresAt");
      if (updates.status && updates.status !== bot.status) changedFields.push("status");
      
      await storage.createAuditLog({
        timestamp: new Date().toISOString(),
        userRole: bot.createdBy,
        botId: bot.id,
        botName: updated?.name || bot.name,
        action: "bot_edited",
        outcome: "Success",
        details: `Bot edited: ${changedFields.join(", ")} (v${bot.version} -> v${updated?.version})`,
        version: updated?.version,
      });
      
      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update bot" });
    }
  });

  app.delete("/api/bots/:id", async (req, res) => {
    try {
      const bot = await storage.getBot(req.params.id);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      await storage.deleteBot(req.params.id);
      
      await storage.createAuditLog({
        timestamp: new Date().toISOString(),
        userRole: bot.createdBy,
        botId: bot.id,
        botName: bot.name,
        action: "bot_deleted",
        outcome: "Success",
        details: `Bot "${bot.name}" deleted`,
        version: bot.version,
      });
      
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ error: "Failed to delete bot" });
    }
  });

  app.post("/api/bots/:id/duplicate", async (req, res) => {
    try {
      const duplicate = await storage.duplicateBot(req.params.id);
      if (!duplicate) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      await storage.createAuditLog({
        timestamp: new Date().toISOString(),
        userRole: duplicate.createdBy,
        botId: duplicate.id,
        botName: duplicate.name,
        action: "bot_created",
        outcome: "Success",
        details: `Bot duplicated from original`,
        version: 1,
      });
      
      res.status(201).json(duplicate);
    } catch (error) {
      res.status(500).json({ error: "Failed to duplicate bot" });
    }
  });

  app.post("/api/translate", async (req, res) => {
    try {
      const { prompt, objectType = "Case" } = req.body;
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Prompt is required" });
      }
      
      const workflow = await storage.translatePrompt(prompt, objectType as ObjectType);
      res.json({ workflow });
    } catch (error) {
      res.status(500).json({ error: "Failed to translate prompt" });
    }
  });

  app.post("/api/validate", async (req, res) => {
    try {
      const { workflow, userRole, objectType = "Case" } = req.body;
      if (!workflow) {
        return res.status(400).json({ error: "Workflow is required" });
      }
      
      const parsed = workflowSchema.parse(workflow);
      const result = await storage.validateWorkflow(parsed, userRole || "User", objectType as ObjectType);
      res.json(result);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ 
          valid: false, 
          errors: error.errors.map(e => ({
            code: "INVALID_SCHEMA",
            message: e.message,
            severity: "error",
            fix: `Fix the ${e.path.join(".")} field`,
          }))
        });
      }
      res.status(500).json({ error: "Failed to validate workflow" });
    }
  });

  app.get("/api/templates", async (req, res) => {
    try {
      const templates = await storage.getTemplates();
      const role = req.query.role as string | undefined;
      if (role) {
        return res.json(templates.filter(t => t.role === role));
      }
      res.json(templates);
    } catch (error) {
      res.status(500).json({ error: "Failed to get templates" });
    }
  });

  app.get("/api/mock-cases", async (req, res) => {
    try {
      const cases = await storage.getMockCases();
      res.json(cases);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mock cases" });
    }
  });

  app.get("/api/mock-opportunities", async (req, res) => {
    try {
      const opportunities = await storage.getMockOpportunities();
      res.json(opportunities);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mock opportunities" });
    }
  });

  app.get("/api/mock-leads", async (req, res) => {
    try {
      const leads = await storage.getMockLeads();
      res.json(leads);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mock leads" });
    }
  });

  app.get("/api/mock-accounts", async (req, res) => {
    try {
      const accounts = await storage.getMockAccounts();
      res.json(accounts);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mock accounts" });
    }
  });

  app.get("/api/records/:objectType", async (req, res) => {
    try {
      const objectType = req.params.objectType as ObjectType;
      if (!OBJECT_TYPES.includes(objectType)) {
        return res.status(400).json({ error: "Invalid object type" });
      }
      const records = await storage.getRecordsByObjectType(objectType);
      res.json(records);
    } catch (error) {
      res.status(500).json({ error: "Failed to get records" });
    }
  });

  app.post("/api/preview-cases", async (req, res) => {
    try {
      const { selector, objectType = "Case" } = req.body;
      
      const allRecords = await storage.getRecordsByObjectType(objectType as ObjectType);
      
      if (!selector) {
        return res.json({ count: allRecords.length, total: allRecords.length });
      }
      
      const parsed = selectorSchema.safeParse(selector);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      
      const { records: filteredRecords } = await storage.getFilteredRecords(parsed.data, objectType as ObjectType);
      
      res.json({ count: filteredRecords.length, total: allRecords.length });
    } catch (error) {
      res.status(500).json({ error: "Failed to preview cases" });
    }
  });

  app.get("/api/runs", async (req, res) => {
    try {
      const botId = req.query.botId as string | undefined;
      const runs = await storage.getRuns(botId);
      res.json(runs);
    } catch (error) {
      res.status(500).json({ error: "Failed to get runs" });
    }
  });

  app.post("/api/runs/simulate", async (req, res) => {
    try {
      const { botId } = req.body;
      if (!botId) {
        return res.status(400).json({ error: "Bot ID is required" });
      }
      
      const bot = await storage.getBot(botId);
      if (!bot) {
        return res.status(404).json({ error: "Bot not found" });
      }
      
      const objectType = bot.scope?.objectType || "Case";
      const allRecords = await storage.getRecordsByObjectType(objectType);
      
      let recordsToProcess = allRecords;
      let matchDetailsFromSelector = new Map<string, string[]>();
      
      if (bot.selector) {
        const { records: filtered, matchDetails } = await storage.getFilteredRecords(bot.selector, objectType);
        recordsToProcess = filtered;
        matchDetailsFromSelector = matchDetails;
      }
      
      const details: Array<{
        caseId: string;
        matched: boolean;
        matchedRules?: string[];
        actionsApplied: string[];
        blocked?: string[];
      }> = [];
      
      let matchedCases = 0;
      let actionsExecuted = 0;
      let blockedActions = 0;
      
      const getRecordId = (record: any): string => {
        return record.caseId || record.opportunityId || record.leadId || record.accountId || "unknown";
      };
      
      for (const record of recordsToProcess) {
        let matched = true;
        const trigger = bot.workflow.trigger;
        const recordId = getRecordId(record);
        
        // Case-specific triggers
        if (objectType === "Case") {
          if (trigger.caseType && record.caseType !== trigger.caseType) matched = false;
          if (trigger.errorCode && record.errorCode !== trigger.errorCode) matched = false;
          if (trigger.product && record.product !== trigger.product) matched = false;
        }
        
        // Opportunity-specific triggers
        if (objectType === "Opportunity") {
          if (trigger.riskFlag && record.riskFlag !== trigger.riskFlag) matched = false;
          if (trigger.daysInactive && record.daysSinceLastActivity < trigger.daysInactive) matched = false;
          if (trigger.stage && record.stage !== trigger.stage) matched = false;
        }
        
        // Lead-specific triggers
        if (objectType === "Lead") {
          if (trigger.status && record.status !== trigger.status) matched = false;
        }
        
        // Account-specific triggers
        if (objectType === "Account") {
          if (trigger.healthScore === "critical" && record.healthScore > 20) matched = false;
        }
        
        // Common triggers
        if (trigger.region && record.region !== trigger.region) matched = false;
        if (trigger.keywords && trigger.keywords.length > 0 && record.keywords) {
          const hasKeyword = trigger.keywords.some((k: string) => 
            record.keywords.some((rk: string) => rk.toLowerCase().includes(k.toLowerCase()))
          );
          if (!hasKeyword) matched = false;
        }
        
        const selectorRules = matchDetailsFromSelector.get(recordId) || [];
        
        if (matched) {
          matchedCases++;
          const appliedActions: string[] = [];
          const blockedList: string[] = [];
          
          for (const action of bot.workflow.actions) {
            if (bot.workflow.safeguards.allowedActions.includes(action.type)) {
              appliedActions.push(action.type);
              actionsExecuted++;
            } else {
              blockedList.push(action.type);
              blockedActions++;
            }
          }
          
          details.push({
            caseId: recordId,
            matched: true,
            matchedRules: selectorRules.length > 0 ? selectorRules : undefined,
            actionsApplied: appliedActions,
            blocked: blockedList.length > 0 ? blockedList : undefined,
          });
        } else {
          details.push({
            caseId: recordId,
            matched: false,
            matchedRules: selectorRules.length > 0 ? selectorRules : undefined,
            actionsApplied: [],
          });
        }
      }
      
      const status = blockedActions > 0 ? "partial" : matchedCases > 0 ? "success" : "failed";
      
      const run = await storage.createRun({
        botId,
        botName: bot.name,
        objectType,
        executedAt: new Date().toISOString(),
        totalCases: recordsToProcess.length,
        totalScanned: allRecords.length,
        totalMatched: recordsToProcess.length,
        matchedCases,
        actionsExecuted,
        blockedActions,
        status,
        details,
      });
      
      await storage.createAuditLog({
        timestamp: new Date().toISOString(),
        userRole: bot.createdBy,
        botId: bot.id,
        botName: bot.name,
        botRole: bot.scope?.role || "Support",
        objectType,
        action: "run_executed",
        outcome: status === "success" ? "Success" : status === "partial" ? "Partial" : "Failed",
        details: `Scanned ${allRecords.length}, Selected ${recordsToProcess.length}, Matched ${matchedCases} ${objectType}s, ${actionsExecuted} actions executed`,
        version: bot.version,
      });
      
      res.json(run);
    } catch (error) {
      res.status(500).json({ error: "Failed to run simulation" });
    }
  });

  app.get("/api/audit-logs", async (req, res) => {
    try {
      const botId = req.query.botId as string | undefined;
      const logs = await storage.getAuditLogs(botId);
      res.json(logs);
    } catch (error) {
      res.status(500).json({ error: "Failed to get audit logs" });
    }
  });

  return httpServer;
}
