export const allowedStatuses = ["Open", "In Progress", "Resolved", "Closed"] as const;
export type IssueStatus = (typeof allowedStatuses)[number];

export const transitions: Record<IssueStatus, IssueStatus[]> = {
  Open: ["In Progress", "Closed"],
  "In Progress": ["Open", "Resolved", "Closed"],
  Resolved: ["In Progress", "Closed"],
  Closed: ["Open"]
};

export function canTransition(current: IssueStatus, next: IssueStatus): boolean {
  return transitions[current]?.includes(next) ?? false;
}
