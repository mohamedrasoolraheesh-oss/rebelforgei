export type RecoveryLog = { agent: string; message: string };

export function hasSavedAgentOutput({
  agentName,
  doneMessage,
  requiredFiles,
  savedFileNames,
  logs,
  projectStatus,
}: {
  agentName: string;
  doneMessage: string;
  requiredFiles: readonly string[];
  savedFileNames: readonly string[];
  logs: readonly RecoveryLog[];
  projectStatus: string;
}): boolean {
  if (projectStatus === "completed") return true;
  if (requiredFiles.length === 0) {
    return logs.some((log) => log.agent === agentName && log.message === doneMessage);
  }
  return requiredFiles.every((required) => savedFileNames.includes(required));
}