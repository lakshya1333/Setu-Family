/**
 * A read-only MCP connector, so an agent (in Sarvam Cowork, for one) can ask what a family is waiting on.
 * It serves the invented sample family only, so it needs no key and can leak nothing.
 */
import express, { type Express } from "express";
import { SAMPLE_GUIDES } from "./sample-guides.js";

const NOTE = "Sample data: an invented family. Not real messages.";
const WAITING = [
  { from: "Maa", kind: "question", sent: "2026-12-21T10:05", message: "Beta, dawai khatam ho gayi. Kab mangwaoge?", meaning: "Maa's medicine has run out and she is asking when you will order it." },
  { from: "Maa", kind: "question", sent: "2026-12-22T18:45", message: "TV mein WiFi kaise lagate hain? Netflix nahi chal raha", meaning: "Maa needs help connecting the TV to WiFi." },
  { from: "Rohan", kind: "promise", sent: "2026-12-20T20:52", message: "Pakka maa, Sunday ko call karunga", meaning: "Rohan promised to call Maa on Sunday.", due: "2026-12-27" },
  { from: "Papa", kind: "date", sent: "2026-12-19T09:15", message: "Bijli ka bill 28 tareekh tak bharna hai", meaning: "The electricity bill is due on 28 December.", due: "2026-12-28" },
];

const TOOLS = [
  { name: "waiting_messages", description: "What the sample family is still waiting on: questions, promises and due dates, oldest first, with the original message." },
  { name: "family_guides", description: "The how-to steps the sample family has written for its parents, such as connecting the TV to WiFi." },
].map((t) => ({ ...t, inputSchema: { type: "object", properties: {}, additionalProperties: false }, annotations: { readOnlyHint: true } }));

const answer = (name: unknown) =>
  name === "waiting_messages" ? [...WAITING].sort((a, b) => a.sent.localeCompare(b.sent)) : name === "family_guides" ? SAMPLE_GUIDES : null;

/** Streamable HTTP without sessions: one JSON-RPC message in, one JSON reply out. */
export function connectorRoutes(app: Express) {
  app.post("/api/mcp", express.json({ limit: "16kb" }), (req, res) => {
    const { id, method, params } = (req.body ?? {}) as { id?: unknown; method?: string; params?: { name?: unknown; protocolVersion?: unknown } };
    if (id === undefined) return void res.status(202).end(); // a notification expects no reply
    const reply = (result: unknown) => void res.json({ jsonrpc: "2.0", id, result });
    const refuse = (code: number, message: string) => void res.json({ jsonrpc: "2.0", id, error: { code, message } });
    if (method === "initialize") return reply({ protocolVersion: typeof params?.protocolVersion === "string" ? params.protocolVersion : "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: "setufamily", version: "1.0.0" }, instructions: NOTE });
    if (method === "ping") return reply({});
    if (method === "tools/list") return reply({ tools: TOOLS });
    if (method === "tools/call") {
      const found = answer(params?.name);
      return found ? reply({ content: [{ type: "text", text: `${NOTE}\n${JSON.stringify(found, null, 2)}` }] }) : refuse(-32602, "There is no such tool.");
    }
    refuse(-32601, "Not supported.");
  });
  app.all("/api/mcp", (_req, res) => void res.status(405).set("Allow", "POST").end());
}
