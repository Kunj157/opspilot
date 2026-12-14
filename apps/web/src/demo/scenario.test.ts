import { describe, expect, it } from "vitest";

import { answer, DEMO_INCIDENT_ID } from "./scenario";

const none = new URLSearchParams();
const OTHER_INCIDENT = "00000000-0000-4000-8000-000000000002";

describe("demo scenario", () => {
  it("answers a runbook with the sections the detail page renders", () => {
    const list = answer("GET", "/api/v1/runbooks", none, null).body as { items: { id: string }[] };
    for (const { id } of list.items) {
      const runbook = answer("GET", `/api/v1/runbooks/${id}`, none, null).body as {
        environment: string;
        sections: { heading: string; body: string }[];
      };
      expect(runbook.environment).toBe("all");
      expect(runbook.sections.length).toBeGreaterThan(0);
      for (const section of runbook.sections) expect(section.body).not.toBe("");
    }
  });

  it("answers runbook search with hits", () => {
    const { body } = answer("GET", "/api/v1/runbooks/search", new URLSearchParams({ q: "rollback" }), null);
    const hits = (body as { items: { runbook_id: string; heading: string; score: number; flagged: boolean }[] }).items;
    expect(hits.length).toBeGreaterThan(0);
    for (const hit of hits) {
      expect(hit.heading).not.toBe("");
      expect(hit.score).toBeGreaterThan(0);
      expect(hit.flagged).toBe(false);
    }
    const nothing = answer("GET", "/api/v1/runbooks/search", new URLSearchParams({ q: "zzzz" }), null);
    expect((nothing.body as { items: unknown[] }).items).toEqual([]);
  });

  it.each([
    ["POST", `/api/v1/incidents/${OTHER_INCIDENT}/resolve`],
    ["POST", `/api/v1/incidents/${OTHER_INCIDENT}/acknowledge`],
    ["PATCH", `/api/v1/incidents/${OTHER_INCIDENT}`],
    ["PATCH", `/api/v1/incidents/${DEMO_INCIDENT_ID}`],
    ["POST", `/api/v1/incidents/${DEMO_INCIDENT_ID}/resolve`],
  ])("says the replay does not support %s %s", (method, path) => {
    const { status, body } = answer(method, path, none, { version: 1 });
    expect(status).toBe(409);
    expect((body as { detail: { message: string } }).detail.message).toMatch(/not available in the demo/);
  });

  it("only investigates the replayed incident", () => {
    expect(answer("POST", `/api/v1/incidents/${OTHER_INCIDENT}/investigation`, none, null).status).toBe(409);
    expect(answer("POST", `/api/v1/incidents/${DEMO_INCIDENT_ID}/investigation`, none, null).status).toBe(202);
  });
});
