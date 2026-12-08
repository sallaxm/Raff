/**
 * File types, most encouraged first. Students' own notes, study guides and
 * worked examples lead; past papers are only for papers an instructor
 * released (see /guidelines).
 */
export const RESOURCE_TYPES = [
  "Notes",
  "Study Guide",
  "Worked Examples",
  "Summary",
  "Cheat Sheet",
  "Lab",
  "Assignment",
  "Past Paper",
  "Other",
] as const;

export type ResourceType = (typeof RESOURCE_TYPES)[number];
