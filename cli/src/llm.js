import { TOOL_DEFINITIONS } from "./tools.js";

/**
 * Calls the chat completions model with the given messages and the available
 * tools. Reads its configuration from process.env at call time, because
 * app.js loads settings.env after the imports run.
 *
 * Returns the assistant message: data.choices[0].message.
 */
export async function callModel(messages) {
  // Read settings inside the function, not at module load time.
  const baseUrl = process.env.OPENAI_BASE_URL;
  const apiKey = process.env.OPENAI_API_KEY;
  const model = process.env.OPENAI_MODEL;
  const temperature = process.env.TEMPERATURE;
  const maxTokens = process.env.MAX_TOKENS;

  if (!baseUrl) {
    throw new Error("OPENAI_BASE_URL is not set");
  }

  if (!model) {
    throw new Error("OPENAI_MODEL is not set");
  }

  const body = {
    model,
    messages,
    tools: TOOL_DEFINITIONS,
    tool_choice: "auto",
    temperature: Number(temperature),
    max_tokens: Number(maxTokens),
  };

  const headers = {
    "Content-Type": "application/json",
  };

  // Add the Authorization header only when an API key is provided.
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }

  console.log("REQUEST SENT TO MODEL");
  console.log(JSON.stringify(body, null, 2));

  // OPENAI_BASE_URL is already the full endpoint; do not append any path.
  const response = await fetch(baseUrl, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(
      `Model request failed with status ${response.status}: ${text}`
    );
  }

  const data = await response.json();

  console.log("MODEL RESPONSE");
  console.log(JSON.stringify(data.choices[0].message, null, 2));

  console.log("FINISH REASON");
  console.log(data.choices[0].finish_reason);

  return data.choices[0].message;
}
