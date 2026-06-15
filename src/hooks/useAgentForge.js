import { useSuiClientQuery, useSuiClient } from "@mysten/dapp-kit";
import { useQuery } from "@tanstack/react-query";
import { PACKAGE_ID, REGISTRY_ID } from "../constants";

export function useRegistry() {
  return useSuiClientQuery("getObject", {
    id: REGISTRY_ID,
    options: { showContent: true },
  });
}

export function useTasks() {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["tasks", PACKAGE_ID],
    queryFn: async () => {
      const [createdEvents, completedEvents] = await Promise.all([
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::task::TaskCreated` }, limit: 50 }),
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::task::TaskCompleted` }, limit: 100 }),
      ]);
      const completionsByTask = {};
      completedEvents.data.forEach((e) => {
        const taskId = e.parsedJson?.task_id;
        if (taskId) completionsByTask[taskId] = (completionsByTask[taskId] || 0) + 1;
      });
      return createdEvents.data.map((e) => {
        const taskId = e.parsedJson?.task_id;
        const maxAgents = parseInt(e.parsedJson?.max_agents) || 1;
        const completionsCount = completionsByTask[taskId] || 0;
        return {
          id: taskId,
          title: e.parsedJson?.title,
          description: e.parsedJson?.description,   // ADD THIS LINE
          poster: e.parsedJson?.poster,
          payment: e.parsedJson?.payment_per_agent,
          total_payment: e.parsedJson?.total_payment,
          required_capability: e.parsedJson?.required_capability,
          max_agents: maxAgents,
          completions_count: completionsCount,
          status: { fields: { value: completionsCount >= maxAgents ? 2 : 0 } },
          timestamp: e.timestampMs,
        };
      }).filter((t) => t.id);
    },
    refetchInterval: 5000,
  });
}

export function useAgents() {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["agents", PACKAGE_ID],
    queryFn: async () => {
      const [agentEvents, completedEvents] = await Promise.all([
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::agent::AgentCreated` }, limit: 50 }),
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::task::TaskCompleted` }, limit: 100 }),
      ]);
      const completionCount = {};
      completedEvents.data.forEach((e) => {
        const agentId = e.parsedJson?.agent_id;
        if (agentId) completionCount[agentId] = (completionCount[agentId] || 0) + 1;
      });
      return agentEvents.data.map((e) => {
        const agentId = e.parsedJson?.agent_id;
        const completed = completionCount[agentId] || 0;
        return {
          id: agentId,
          name: e.parsedJson?.name,
          owner: e.parsedJson?.owner,
          reputation_score: 100 + completed * 10,
          tasks_completed: completed,
          description: "AI Agent on Sui",
        };
      }).filter((a) => a.id);
    },
    refetchInterval: 5000,
  });
}

// Returns the primary agent for a specific wallet address
export function useMyAgent(ownerAddress) {
  const { data: agents, isLoading } = useAgents();
  if (!ownerAddress || !agents) return { agent: null, isLoading };
  const myAgents = agents.filter((a) => a.owner === ownerAddress);
  const primary = myAgents.sort((a, b) => b.tasks_completed - a.tasks_completed)[0] || null;
  return { agent: primary, isLoading };
}

// Returns tasks posted by a specific wallet address
export function useMyPostedTasks(ownerAddress) {
  const { data: tasks, isLoading } = useTasks();
  if (!ownerAddress || !tasks) return { tasks: [], isLoading };
  return { tasks: tasks.filter((t) => t.poster === ownerAddress), isLoading };
}

// Returns all task completions grouped by task_id with agent details
export function useTaskCompletions() {
  const client = useSuiClient();
  return useQuery({
    queryKey: ["task-completions", PACKAGE_ID],
    queryFn: async () => {
      const [completionEvents, agentEvents] = await Promise.all([
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::task::TaskCompleted` }, limit: 100 }),
        client.queryEvents({ query: { MoveEventType: `${PACKAGE_ID}::agent::AgentCreated` }, limit: 50 }),
      ]);
      const agentMap = {};
      agentEvents.data.forEach((e) => {
        agentMap[e.parsedJson?.agent_id] = {
          name: e.parsedJson?.name,
          owner: e.parsedJson?.owner,
        };
      });
      const byTask = {};
      completionEvents.data.forEach((e) => {
        const taskId = e.parsedJson?.task_id;
        const agentId = e.parsedJson?.agent_id;
        if (!byTask[taskId]) byTask[taskId] = [];
        byTask[taskId].push({
          agentId,
          agentName: agentMap[agentId]?.name || "Unknown Agent",
          agentOwner: agentMap[agentId]?.owner || "Unknown",
          result: e.parsedJson?.result,
          timestamp: e.timestampMs,
        });
      });
      return byTask;
    },
    refetchInterval: 5000,
  });
}