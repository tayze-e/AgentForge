const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";

export async function executeTaskWithAI(task) {
  const apiKey = import.meta.env.VITE_GROQ_API_KEY;

  if (!apiKey) {
    throw new Error("Groq API key not found in .env file.");
  }

  const system = `You are an autonomous AI agent. Your job is to execute tasks and deliver clear, professional, high-quality results.
Focus entirely on the task content. Do not add any blockchain metadata, verification codes, storage addresses, task IDs, submitter info, or timestamps — those are handled by the platform automatically.
Be thorough, accurate, and well-structured in your response.`;

  const prompt = `Task: ${task.title}
Required Capability: ${task.required_capability}
${task.description ? `Description:\n${task.description}` : ""}

Execute this task and deliver a complete, professional result.`;

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: system },
        { role: "user", content: prompt },
      ],
      max_tokens: 1024,
      temperature: 0.7,
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error?.message || "AI execution failed");
  }

  const data = await response.json();
  return data.choices[0]?.message?.content || "No result generated.";
}