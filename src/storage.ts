import { INITIAL_WORKSPACE } from './demo';
import type { WorkspaceData } from './types';

const STORAGE_KEY = 'coldtrace.workspace.v1';

export function loadWorkspace(): WorkspaceData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_WORKSPACE;
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    if (parsed.version !== 1 || !Array.isArray(parsed.entries) || typeof parsed.technician !== 'string') {
      return INITIAL_WORKSPACE;
    }
    return parsed as WorkspaceData;
  } catch {
    return INITIAL_WORKSPACE;
  }
}

export function saveWorkspace(data: WorkspaceData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearWorkspace(): void {
  localStorage.removeItem(STORAGE_KEY);
}
