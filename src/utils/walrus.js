const WALRUS_PUBLISHER = "https://publisher.walrus-testnet.walrus.space";
const WALRUS_AGGREGATOR = "https://aggregator.walrus-testnet.walrus.space";

export async function storeOnWalrus(taskTitle, capability, result, agentId) {
  const payload = JSON.stringify({
    platform: "AgentForge",
    network: "Sui Testnet",
    task: taskTitle,
    capability,
    result,
    agent: agentId,
    timestamp: new Date().toISOString(),
  }, null, 2);

  const response = await fetch(
    `${WALRUS_PUBLISHER}/v1/blobs?epochs=5`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/octet-stream" },
      body: new TextEncoder().encode(payload),
    }
  );

  if (!response.ok) {
    throw new Error("Walrus upload failed: " + response.status);
  }

  const data = await response.json();
  const blobId =
    data.newlyCreated?.blobObject?.blobId ||
    data.alreadyCertified?.blobId;

  if (!blobId) {
    throw new Error("No blob ID returned from Walrus");
  }

  return {
    blobId,
    viewUrl: `${WALRUS_AGGREGATOR}/v1/blobs/${blobId}`,
  };
}

export function getWalrusViewUrl(blobId) {
  return `${WALRUS_AGGREGATOR}/v1/blobs/${blobId}`;
}