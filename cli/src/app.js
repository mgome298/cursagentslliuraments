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

// Conversation to send to the model. The first student's first name is written
// directly into the user message.
const messages = [
  SYSTEM_MESSAGE,
  { role: "user", content: "Quantes pràctiques té pendents Anna?" },
];

// Call the model once.
const message = await callModel(messages);

// If the model requested tool calls, execute each one and show the result.
// The results are not sent back to the model yet.
if (message.tool_calls) {
  for (const toolCall of message.tool_calls) {
    const name = toolCall.function.name;
    const rawArguments = toolCall.function.arguments;

    console.log("TOOL CALL DETECTED");
    console.log(name);
    console.log(rawArguments);

    // Parse the arguments. If parsing fails, the result is an error object and
    // the tool is not called.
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
  }
} else {
  // No tool calls: show the model's text answer.
  console.log(message.content);
}
