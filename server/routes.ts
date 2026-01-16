import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBotSchema, workflowSchema, selectorSchema, botSchema } from "@shared/schema";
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
        action: "bot_created",
        outcome: "Success",
        details: `Bot "${bot.name}" created`,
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
      const { prompt } = req.body;
      if (!prompt || typeof prompt !== "string") {
        return res.status(400).json({ error: "Prompt is required" });
      }
      
      const workflow = await storage.translatePrompt(prompt);
      res.json({ workflow });
    } catch (error) {
      res.status(500).json({ error: "Failed to translate prompt" });
    }
  });

  app.post("/api/validate", async (req, res) => {
    try {
      const { workflow, userRole } = req.body;
      if (!workflow) {
        return res.status(400).json({ error: "Workflow is required" });
      }
      
      const parsed = workflowSchema.parse(workflow);
      const result = await storage.validateWorkflow(parsed, userRole || "User");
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

  app.get("/api/mock-cases", async (req, res) => {
    try {
      const cases = await storage.getMockCases();
      res.json(cases);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mock cases" });
    }
  });

  app.post("/api/preview-cases", async (req, res) => {
    try {
      const { selector } = req.body;
      if (!selector) {
        const allCases = await storage.getMockCases();
        return res.json({ count: allCases.length, total: allCases.length });
      }
      
      const parsed = selectorSchema.safeParse(selector);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.errors });
      }
      
      const allCases = await storage.getMockCases();
      const { cases: filteredCases } = await storage.getFilteredCases(parsed.data);
      
      res.json({ count: filteredCases.length, total: allCases.length });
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
      
      const allCases = await storage.getMockCases();
      
      let casesToProcess = allCases;
      let matchDetailsFromSelector = new Map<string, string[]>();
      
      if (bot.selector) {
        const { cases: filtered, matchDetails } = await storage.getFilteredCases(bot.selector);
        casesToProcess = filtered;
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
      
      for (const c of casesToProcess) {
        let matched = true;
        const trigger = bot.workflow.trigger;
        
        if (trigger.caseType && c.caseType !== trigger.caseType) {
          matched = false;
        }
        if (trigger.errorCode && c.errorCode !== trigger.errorCode) {
          matched = false;
        }
        if (trigger.keywords && trigger.keywords.length > 0) {
          const hasKeyword = trigger.keywords.some(k => 
            c.keywords.some(ck => ck.toLowerCase().includes(k.toLowerCase()))
          );
          if (!hasKeyword) matched = false;
        }
        if (trigger.product && c.product !== trigger.product) {
          matched = false;
        }
        if (trigger.region && c.region !== trigger.region) {
          matched = false;
        }
        
        const selectorRules = matchDetailsFromSelector.get(c.caseId) || [];
        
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
            caseId: c.caseId,
            matched: true,
            matchedRules: selectorRules.length > 0 ? selectorRules : undefined,
            actionsApplied: appliedActions,
            blocked: blockedList.length > 0 ? blockedList : undefined,
          });
        } else {
          details.push({
            caseId: c.caseId,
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
        executedAt: new Date().toISOString(),
        totalCases: casesToProcess.length,
        totalScanned: allCases.length,
        totalMatched: casesToProcess.length,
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
        action: "run_executed",
        outcome: status === "success" ? "Success" : status === "partial" ? "Partial" : "Failed",
        details: `Scanned ${allCases.length}, Selected ${casesToProcess.length}, Matched ${matchedCases} cases, ${actionsExecuted} actions executed`,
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
