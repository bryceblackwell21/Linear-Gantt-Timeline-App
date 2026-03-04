# Project Timeline

Interactive Gantt chart dashboard synced with Linear. Displays a nested hierarchy of **Initiatives → Projects → Milestones → Issues** with label-based sub-grouping, color customization, and admin editing with write-back to Linear.

## Features

- **Live sync** with Linear API (5-min cache, manual refresh available)
- **Nested hierarchy**: Initiative → Project → Milestone → Label Group → Issue
- **Collapsible** at every level
- **Resizable** left panel (drag the edge)
- **Horizontal scrolling** timeline with month headers, week grid, and today marker
- **Label filtering** across all projects
- **Search** by issue title or identifier
- **Admin mode** (password-protected):
  - Edit start/end dates inline
  - Custom colors on milestones, projects, and initiatives
  - Pending changes panel with review-before-commit workflow
  - Write changes back to Linear
- **Read-only mode** for stakeholders (default)

## Quick Start

### 1. Clone and install

```bash
git clone <your-repo-url>
cd project-timeline
npm install
```

### 2. Configure environment

```bash
cp .env.local.example .env.local
```

Edit `.env.local`:

```
LINEAR_API_KEY=lin_api_xxxxxxxxxxxxxxxxxxxxx
ADMIN_PASSWORD=your-secure-password
JWT_SECRET=any-random-32-character-string
```

**Get your Linear API key:** https://linear.app/settings/api → Create a "Personal API Key" with read/write access.

### 3. Run locally

```bash
npm run dev
```

Open http://localhost:3000

### 4. Deploy to Vercel

```bash
# Install Vercel CLI if you haven't
npm i -g vercel

# Deploy
vercel

# Set environment variables in Vercel dashboard:
# LINEAR_API_KEY, ADMIN_PASSWORD, JWT_SECRET
```

Or connect your GitHub repo to Vercel for automatic deploys on push.

## Usage

### Viewing (anyone with the URL)
- Click initiative/project/milestone rows to collapse/expand
- Hover bars for issue details
- Use the label filter to focus on specific workstreams
- Search for specific issues

### Editing (admin only)
1. Click **Admin** → enter your password
2. Click date fields to edit start/end dates
3. Click color swatches to customize colors
4. Changes appear in the **Pending Changes** panel at the bottom
5. Review changes, then click **Commit to Linear** to push them
6. Click **Discard All** to cancel

### Syncing
- Data auto-caches for 5 minutes
- Click **⟳ Sync** to force a fresh pull from Linear
- After committing changes, data auto-refreshes

## Architecture

```
app/
  page.tsx              → Main client component (state management)
  layout.tsx            → Root layout with metadata
  globals.css           → Tailwind + custom styles
  api/
    linear/sync/        → GET: fetch all data from Linear
    linear/update/      → PATCH: write changes back (admin only)
    auth/               → POST: login, DELETE: logout
    auth/status/        → GET: check admin status

components/
  GanttChart.tsx        → Core chart (left panel + timeline)
  Toolbar.tsx           → Header with sync, filter, search, auth
  LoginModal.tsx        → Password entry
  PendingChangesPanel.tsx → Review + commit workflow

lib/
  linear.ts             → Linear SDK wrapper (fetch + write)
  transform.ts          → Raw data → nested hierarchy
  types.ts              → TypeScript interfaces
  cache.ts              → In-memory cache with TTL
  auth.ts               → JWT session management
```

## Extending

- **Add more projects**: They auto-discover from Linear. Any new initiative or project will appear on next sync.
- **Cycle view**: The data model supports adding cycle grouping — add a `groupBy` toggle in the toolbar.
- **Export**: Add a PDF/PNG export using `html2canvas` or a server-side renderer.
