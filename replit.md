# AutoFlow AI

AI-powered, low-code automation platform for LinkedIn Support Ops. This is a hackathon prototype that lets users create automation bots using natural language.

## Overview

AutoFlow AI enables Support Leads to:
- Describe automations in natural language
- Convert descriptions into structured workflows
- Validate workflows against guardrails
- Simulate runs on mock case data
- Track audit logs and governance

## Tech Stack

- **Frontend**: React + Vite + TypeScript
- **Backend**: Node.js + Express
- **Data**: In-memory storage (MemStorage)
- **Styling**: Tailwind CSS + shadcn/ui components
- **AI**: Rules-based parser (mock AI translation)

## Project Structure

```
client/
  src/
    components/     # React components
      theme-provider.tsx  # Dark mode support
      theme-toggle.tsx    # Theme toggle button
      ui/                 # shadcn UI components
    pages/
      dashboard.tsx       # Main dashboard with stats
      create-bot.tsx      # 5-step bot creation wizard
      bot-library.tsx     # List all bots with filters
      bot-detail.tsx      # Bot detail view
      runs.tsx            # Run history
      run-simulation.tsx  # Simulation execution
      governance.tsx      # Audit logs
    App.tsx              # Main app with routing and sidebar
    
server/
  routes.ts        # Express API routes
  storage.ts       # In-memory storage implementation
  
shared/
  schema.ts        # TypeScript types and Zod schemas
```

## API Endpoints

- `GET /api/stats` - Dashboard statistics
- `GET /api/bots` - List all bots
- `GET /api/bots/:id` - Get bot by ID
- `POST /api/bots` - Create new bot
- `PATCH /api/bots/:id` - Update bot
- `DELETE /api/bots/:id` - Delete bot
- `POST /api/bots/:id/duplicate` - Duplicate bot
- `POST /api/translate` - Translate natural language to workflow
- `POST /api/validate` - Validate workflow against guardrails
- `GET /api/mock-cases` - Get mock case dataset
- `GET /api/runs` - Get run history
- `POST /api/runs/simulate` - Execute simulation
- `GET /api/audit-logs` - Get audit log entries

## Features

### Dashboard
- Quick stats (bots created, active bots, runs today, success rate)
- Navigation cards to all features
- Quick start tips

### Create Bot Wizard (5 Steps)
1. **Intent**: Natural language description with example prompts
2. **Translate**: AI-generated workflow (editable JSON)
3. **Validate**: Guardrails check with error/warning details
4. **Connect**: Select mock connectors
5. **Save**: Name, description, and finalize

### Bot Library
- Search and filter (by status, connector)
- Actions: View, Activate/Deactivate, Duplicate, Delete

### Bot Detail
- Workflow visualization
- Recent runs history
- Audit log for the bot

### Run Simulation
- Select bot to run against mock cases
- Progress visualization
- Detailed results with matched/blocked actions

### Governance
- Complete audit log with action types
- Summary statistics

## Guardrails

The system enforces:
- Only allowed action types (attachKB, addNote, assignQueue, notifyChannel, closeCase, escalate, tagIncident)
- Lead role required for closeCase and escalate
- Max 50 cases per run
- Expiration date required for incident bots

## Running the App

The app runs on `npm run dev` which starts the Express server on port 5000.

## Development Notes

- Uses wouter for client-side routing
- TanStack Query for data fetching
- Dark mode support via ThemeProvider
- All data is stored in-memory (resets on server restart)
