import { LinearClient } from "@linear/sdk";

// ══════════════════════════════════════════════
// Linear API Client
// Fetches: Initiatives → Projects → Milestones → Issues
// Writes: Issue date updates back to Linear
// ══════════════════════════════════════════════

function getClient() {
  const apiKey = process.env.LINEAR_API_KEY;
  if (!apiKey) throw new Error("LINEAR_API_KEY not set");
  return new LinearClient({ apiKey });
}

// ── FETCH ALL DATA ──

export async function fetchAllData() {
  const client = getClient();

  // 1. Fetch all initiatives with their projects
  const initiatives = await fetchInitiatives(client);

  // 2. Fetch all projects (including ones not in initiatives)
  const allProjects = await fetchProjects(client);

  // 3. For each project, fetch milestones and issues
  const projectsWithData = await Promise.all(
    allProjects.map(async (proj) => {
      const [milestones, issues] = await Promise.all([
        fetchMilestones(client, proj.id),
        fetchProjectIssues(client, proj.id),
      ]);
      return { ...proj, milestones, issues };
    })
  );

  return { initiatives, projects: projectsWithData };
}

async function fetchInitiatives(client: LinearClient) {
  const result = await client.initiatives({
    first: 50,
    includeArchived: false,
  });

  const initiatives = [];
  for (const init of result.nodes) {
    const projects = await init.projects({ first: 50 });
    initiatives.push({
      id: init.id,
      name: init.name,
      description: init.description || undefined,
      url: `https://linear.app/initiative/${init.id}`,
      color: init.color || "#818cf8",
      projectIds: projects.nodes.map((p) => p.id),
    });
  }
  return initiatives;
}

async function fetchProjects(client: LinearClient) {
  const result = await client.projects({
    first: 100,
    includeArchived: false,
  });

  const projects = [];
  for (const proj of result.nodes) {
    const status = await proj.status;
    const lead = await proj.lead;
    projects.push({
      id: proj.id,
      name: proj.name,
      description: proj.description || undefined,
      url: proj.url,
      startDate: proj.startDate || null,
      targetDate: proj.targetDate || null,
      status: status?.name || "Unknown",
      lead: lead?.name || undefined,
      color: proj.color || "#818cf8",
    });
  }
  return projects;
}

async function fetchMilestones(client: LinearClient, projectId: string) {
  // Use the project to get its milestones
  const project = await client.project(projectId);
  const milestonesConnection = await project.projectMilestones({
    first: 50,
  });

  return milestonesConnection.nodes.map((ms) => ({
    id: ms.id,
    name: ms.name,
    description: ms.description || undefined,
    targetDate: ms.targetDate || null,
    progress: `${Math.round(((ms as any).progress || 0) * 100)}%`,
    sortOrder: ms.sortOrder,
  }));
}

async function fetchProjectIssues(client: LinearClient, projectId: string) {
  const allIssues: any[] = [];
  let hasNextPage = true;
  let after: string | undefined;

  while (hasNextPage) {
    const result = await client.issues({
      first: 100,
      after,
      filter: {
        project: { id: { eq: projectId } },
      },
      includeArchived: false,
    });

    for (const issue of result.nodes) {
      const assignee = await issue.assignee;
      const state = await issue.state;
      const labels = await issue.labels();
      const milestone = await issue.projectMilestone;

      allIssues.push({
        id: issue.id,
        identifier: issue.identifier,
        title: issue.title,
        description: issue.description || undefined,
        url: issue.url,
        status: state?.name || "Unknown",
        priority: {
          value: issue.priority,
          name: issue.priorityLabel,
        },
        labels: labels.nodes.map((l) => l.name),
        assignee: assignee?.name || undefined,
        dueDate: issue.dueDate || null,
        startDate: (issue as any).startDate || null,
        completedAt: issue.completedAt
          ? issue.completedAt.toISOString()
          : null,
        milestoneId: milestone?.id || null,
        milestoneName: milestone?.name || null,
        projectId,
      });
    }

    hasNextPage = result.pageInfo.hasNextPage;
    after = result.pageInfo.endCursor;
  }

  return allIssues;
}

// ── WRITE BACK TO LINEAR ──

export async function updateIssueDates(
  issueId: string,
  updates: { dueDate?: string | null; startDate?: string | null }
) {
  const client = getClient();
  const payload: any = {};
  if ("dueDate" in updates) payload.dueDate = updates.dueDate || null;
  if ("startDate" in updates) payload.startDate = updates.startDate || null;

  const result = await client.updateIssue(issueId, payload);
  return { success: result.success };
}

export async function updateIssueMilestone(
  issueId: string,
  milestoneId: string | null
) {
  const client = getClient();
  const result = await client.updateIssue(issueId, {
    projectMilestoneId: milestoneId,
  });
  return { success: result.success };
}
