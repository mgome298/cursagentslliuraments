import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath, pathToFileURL } from "node:url";

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

export const dataFile = fileURLToPath(
  new URL("../../../data/lliuraments.json", import.meta.url)
);

export function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function listPending(data, group) {
  const delivered = new Set(
    data.deliveries.map(({ studentId, practiceId }) => `${studentId}:${practiceId}`)
  );

  return data.students
    .filter((student) => group === undefined || student.group === group)
    .map((student) => ({
      studentId: student.id,
      name: student.name,
      group: student.group,
      pendingPractices: data.practices
        .filter((practice) => !delivered.has(`${student.id}:${practice.id}`))
        .map(({ id, title, dueDate }) => ({ id, title, dueDate }))
    }));
}

export function addDelivery(data, studentId, practiceId, date) {
  const student = data.students.find(({ id }) => id === studentId);
  if (!student) {
    throw new Error(`Student with ID ${studentId} does not exist.`);
  }

  const practice = data.practices.find(({ id }) => id === practiceId);
  if (!practice) {
    throw new Error(`Practice with ID ${practiceId} does not exist.`);
  }

  if (!isValidDate(date)) {
    throw new Error("Date must be a real calendar date in YYYY-MM-DD format.");
  }

  if (
    data.deliveries.some(
      (delivery) => delivery.studentId === studentId && delivery.practiceId === practiceId
    )
  ) {
    throw new Error(
      `Student ${student.name} has already delivered practice ${practice.title}.`
    );
  }

  const delivery = { studentId, practiceId, date };
  data.deliveries.push(delivery);
  return delivery;
}

export function removeDelivery(data, studentId, practiceId) {
  const index = data.deliveries.findIndex(
    (delivery) => delivery.studentId === studentId && delivery.practiceId === practiceId
  );

  if (index === -1) {
    throw new Error(
      `Delivery for student ID ${studentId} and practice ID ${practiceId} does not exist.`
    );
  }

  data.deliveries.splice(index, 1);
}

async function readData() {
  const content = await readFile(dataFile, "utf8");
  return JSON.parse(content);
}

async function writeData(data) {
  await writeFile(dataFile, JSON.stringify(data, null, 2), "utf8");
}

function toolResult(value) {
  return {
    content: [{ type: "text", text: JSON.stringify(value, null, 2) }]
  };
}

function errorResult(error) {
  return {
    content: [{ type: "text", text: error.message }],
    isError: true
  };
}

export function createServer() {
  const server = new McpServer({
    name: "deliveries",
    version: "1.0.0"
  });

  server.registerTool(
    "list_pending",
    {
      title: "List pending deliveries",
      description:
        "List the practices that each student has not delivered, optionally filtered by group.",
      inputSchema: {
        group: z.string().optional().describe("Student group to filter by.")
      }
    },
    async ({ group }) => {
      try {
        const data = await readData();
        return toolResult(listPending(data, group));
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "add_delivery",
    {
      title: "Add a delivery",
      description: "Record a student delivery after validating the student, practice, and date.",
      inputSchema: {
        studentId: z.number().int().describe("Student ID."),
        practiceId: z.number().int().describe("Practice ID."),
        date: z.string().describe("Delivery date in YYYY-MM-DD format.")
      }
    },
    async ({ studentId, practiceId, date }) => {
      try {
        const data = await readData();
        const delivery = addDelivery(data, studentId, practiceId, date);
        await writeData(data);
        return toolResult(delivery);
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  server.registerTool(
    "remove_delivery",
    {
      title: "Remove a delivery",
      description: "Remove an existing student delivery.",
      inputSchema: {
        studentId: z.number().int().describe("Student ID."),
        practiceId: z.number().int().describe("Practice ID.")
      }
    },
    async ({ studentId, practiceId }) => {
      try {
        const data = await readData();
        removeDelivery(data, studentId, practiceId);
        await writeData(data);
        return toolResult({ removed: true, studentId, practiceId });
      } catch (error) {
        return errorResult(error);
      }
    }
  );

  return server;
}

async function main() {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}