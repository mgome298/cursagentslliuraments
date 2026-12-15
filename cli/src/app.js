import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { TOOLS } from "./tools.js";
import { callModel } from "./llm.js";

// Resolve the settings file relative to this module, not the current directory.
const settingsPath = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "settings.env"
);

/**
 * Reads cli/settings.env and stores each VARIABLE=value pair in process.env.
 * Empty lines and lines starting with # are ignored; surrounding quotes are
 * stripped from values.
 */
export function loadEnvSettings() {
  const content = readFileSync(settingsPath, "utf8");

  for (const line of content.split("\n")) {
    const trimmed = line.trim();

    if (trimmed === "" || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed
      .slice(separatorIndex + 1)
      .trim()
      .replace(/^"(.*)"$/, "$1")
      .replace(/^'(.*)'$/, "$1");

    process.env[key] = value;
  }
}

loadEnvSettings();

console.log("Lliuraments CLI");

// System message that frames the assistant's role and constraints.
const SYSTEM_MESSAGE = {
  role: "system",
  content:
    "You are an assistant for a teacher using a command-line tool about assignment deliveries. The user may write in Catalan, Spanish, or English. Always answer in the same language as the user. You cannot access the data directly. You can only request the available functions. Use function calling when you need information about students, their deliveries or their pending assignments. Never invent data.",
};

// Read the user question from the command line.
const userMessage = process.argv.slice(2).join(" ");

if (userMessage.trim() === "") {
  console.log('Usage: npm start -- "question"');
  process.exit(1);
}

console.log("USER MESSAGE");
console.log(userMessage);

// Conversation sent to the model, starting with the system message and the
// user question. Tool results are appended as the loop progresses.
const messages = [SYSTEM_MESSAGE, { role: "user", content: userMessage }];

// Function calling loop: call the model, run any tool calls, send the results
// back, and repeat until the model returns a final text answer.
const MAX_MODEL_CALLS = 5;
let finished = false;

for (let call = 1; call <= MAX_MODEL_CALLS; call++) {
  const message = await callModel(messages);

  if (message.tool_calls) {
    // Append the assistant message once, exactly as it arrived.
    messages.push(message);

    // Execute each tool call and send its result back to the model.
    for (const toolCall of message.tool_calls) {
      const name = toolCall.function.name;
      const rawArguments = toolCall.function.arguments;

      console.log("TOOL CALL DETECTED");
      console.log(name);
      console.log(rawArguments);

      // Parse the arguments. If parsing fails, the result is an error object
      // and the tool is not called.
      let result;
      let args;
      try {
        args = JSON.parse(rawArguments);
      } catch {
        result = { error: "invalid JSON arguments" };
      }

      // Run the tool; an unknown name yields an error object.
      if (result === undefined) {
        if (typeof TOOLS[name] === "function") {
          result = TOOLS[name](args);
        } else {
          result = { error: "unknown function" };
        }
      }

      console.log("FUNCTION EXECUTED");
      console.log(JSON.stringify(result, null, 2));

      // Send the tool result back to the model.
      messages.push({
        role: "tool",
        tool_call_id: toolCall.id,
        content: JSON.stringify(result),
      });

      console.log("TOOL RESULT SENT BACK TO MODEL");
    }

    // Loop back to call the model again with the tool results.
    continue;
  }

  // No tool calls: the model returned a final answer, unless it is empty.
  if (message.content) {
    console.log("FINAL MODEL RESPONSE");
    console.log(message.content);
    finished = true;
    break;
  }

  console.log(
    "EMPTY MODEL RESPONSE: no text and no tool calls. If FINISH REASON is length, raise MAX_TOKENS."
  );
  finished = true;
  break;
}

// If the loop ended without a final answer, the model call limit was reached.
if (!finished) {
  console.log(
    `ERROR: reached the maximum number of model calls (${MAX_MODEL_CALLS}) without a final answer.`
  );
  process.exit(1);
}
