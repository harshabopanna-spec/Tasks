import { describe, expect, it } from "vitest";
import { countByProject, matchProjectName } from "./projects";
import { ValidationError, type ProjectRow } from "./types";

const project = (id: string, name: string) =>
  ({ id, name, context: null, archived: false }) as ProjectRow;
const projects = [project("p1", "House move"), project("p2", "Work launch")];

describe("matchProjectName", () => {
  it("matches ignoring case and extra spaces", () => {
    expect(matchProjectName(projects, "house move").id).toBe("p1");
    expect(matchProjectName(projects, "  WORK   launch ").id).toBe("p2");
  });

  it("never guesses: lists the real names instead", () => {
    expect(() => matchProjectName(projects, "House")).toThrow(ValidationError);
    expect(() => matchProjectName(projects, "House")).toThrow(
      'No project called "House". Projects: House move, Work launch.',
    );
    expect(() => matchProjectName([], "Anything")).toThrow(/no projects yet/);
  });
});

describe("countByProject", () => {
  it("counts tasks per project and skips tasks without one", () => {
    const counts = countByProject([
      { project_id: "p1" },
      { project_id: "p1" },
      { project_id: "p2" },
      { project_id: null },
    ]);
    expect(counts.get("p1")).toBe(2);
    expect(counts.get("p2")).toBe(1);
    expect(counts.size).toBe(2);
  });
});
