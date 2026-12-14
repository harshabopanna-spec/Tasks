import { createMcpHandler } from "mcp-handler";
import { describe, expect, it } from "vitest";
import { registerTaskTools } from "./tools";

/** Ask the real connector (no database needed) which tools it offers. */
async function listTools() {
  const handler = createMcpHandler(registerTaskTools, {
    serverInfo: { name: "tasks", version: "test" },
  });
  const res = await handler(
    new Request("http://localhost/api/mcp", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        accept: "application/json, text/event-stream",
        "mcp-protocol-version": "2025-06-18",
      },
      body: JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        method: "tools/list",
        params: {},
      }),
    }),
  );
  const text = await res.text();
  // The reply may be plain JSON or a one-event stream ("data: {...}").
  const json = JSON.parse(
    text.startsWith("{") ? text : text.split("data: ")[1],
  );
  return json.result.tools as {
    name: string;
    description: string;
    inputSchema: { properties?: Record<string, { description?: string }> };
  }[];
}

describe("connector tools", () => {
  it("offers exactly the six tools in the spec", async () => {
    const names = (await listTools()).map((t) => t.name).sort();
    expect(names).toEqual([
      "add_task",
      "complete_task",
      "list_projects",
      "list_tasks",
      "reopen_task",
      "update_task",
    ]);
  });

  it("has no way to delete (stated rule)", async () => {
    for (const t of await listTools()) {
      expect(t.name).not.toMatch(/delete|remove|destroy/i);
    }
  });

  it("tells Claude dates are IST and remind_at is absolute", async () => {
    const tools = await listTools();
    const add = tools.find((t) => t.name === "add_task")!;
    expect(add.description).toMatch(/IST/);
    expect(add.inputSchema.properties?.remind_at?.description).toMatch(
      /absolute time with an offset/,
    );
    for (const name of ["add_task", "list_tasks", "update_task"]) {
      expect(tools.find((t) => t.name === name)!.description).toMatch(/IST/);
    }
  });

  it("offers title search and says to search before changing a named task", async () => {
    const tools = await listTools();
    const list = tools.find((t) => t.name === "list_tasks")!;
    expect(list.inputSchema.properties).toHaveProperty("query");
    for (const name of ["update_task", "complete_task"]) {
      expect(tools.find((t) => t.name === name)!.description).toMatch(
        /first call list_tasks with query.*never guess/,
      );
    }
  });

  it("can list recently completed tasks, so they can be reopened", async () => {
    const tools = await listTools();
    const list = tools.find((t) => t.name === "list_tasks")!;
    expect(list.description).toMatch(/recently_done/);
    expect(list.inputSchema.properties).toHaveProperty("since");
    expect(list.description).toMatch(/exact: true/);
    expect(tools.find((t) => t.name === "reopen_task")!.description).toMatch(
      /recently_done/,
    );
  });
});
