import api from "./client";

export interface Folder {
  id: number;
  workspace: number;
  parent: number | null;
  name: string;
  created_at: string;
}

export const listFolders = (workspaceId: number) =>
  api.get<Folder[]>("/folders/", { params: { workspace: workspaceId } });

export const createFolder = (data: { workspace: number; name: string; parent?: number | null }) =>
  api.post<Folder>("/folders/", data);

export const renameFolder = (id: number, name: string) =>
  api.patch<Folder>(`/folders/${id}/`, { name });

export const deleteFolder = (id: number) => api.delete(`/folders/${id}/`);