import assert from "node:assert/strict";
import test from "node:test";
import { hasSavedAgentOutput } from "./project-recovery";

test("completed website projects reopen with all agents completed", () => {
  assert.equal(hasSavedAgentOutput({
    agentName: "Frontend Agent",
    doneMessage: "Frontend screens implemented",
    requiredFiles: ["index.html"],
    savedFileNames: [],
    logs: [],
    projectStatus: "completed",
  }), true);
});

test("a failed website write is not mistaken for a saved frontend", () => {
  assert.equal(hasSavedAgentOutput({
    agentName: "Frontend Agent",
    doneMessage: "Frontend screens implemented",
    requiredFiles: ["index.html"],
    savedFileNames: [],
    logs: [{ agent: "Frontend Agent", message: "Website was not saved: gateway unavailable" }],
    projectStatus: "interrupted",
  }), false);
});

test("no-file agents recover only from their explicit completion log", () => {
  assert.equal(hasSavedAgentOutput({
    agentName: "Manager Agent",
    doneMessage: "Prompt analysis complete",
    requiredFiles: [],
    savedFileNames: [],
    logs: [{ agent: "Manager Agent", message: "Prompt analysis complete" }],
    projectStatus: "interrupted",
  }), true);
});