import api from "./client";

export interface SearchHit {
  id: number;
  workspace: number;
  title: string;
  snippet: string;
  rank: number;
}

export const searchNotes = (q: string, workspaceId?: number) =>
  api.get<{ query: string; count: number; results: SearchHit[] }>("/search/", {
    params: { q, workspace: workspaceId },
  });