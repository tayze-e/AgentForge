export const PACKAGE_ID =
  "0xc7966f05e2909b456074c054124d3c914ddcfe6247323668b23cf5b7db601758";

export const REGISTRY_ID =
  "0x9fca43b8fcdc3f5f82c87b2aa55bb9967de2007cd8d4fe9573e20f15fb292120";

export const NETWORK = "testnet";
export const FULL_NODE_URL = "https://fullnode.testnet.sui.io:443";

export const MODULES = {
  AGENT: "agent",
  TASK: "task",
  MARKETPLACE: "marketplace",
  REPUTATION: "reputation",
};

export const TASK_STATUS = {
  OPEN: 0,
  COMPLETED: 2,
  CANCELLED: 4,
};

export const REPUTATION_TIERS = {
  0: { name: "Bronze", color: "#CD7F32" },
  1: { name: "Silver", color: "#C0C0C0" },
  2: { name: "Gold", color: "#FFD700" },
  3: { name: "Platinum", color: "#4DA2FF" },
};