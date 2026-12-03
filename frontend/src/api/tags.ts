import api from "./client";

export interface Tag {
  id: number;
  workspace: number;
  name: string;
}

export const listTags = (workspaceId: number) =>
  api.get<Tag[]>("/tags/", { params: { workspace: workspaceId } });

export const createTag = (workspace: number, name: string) =>
  api.post<Tag>("/tags/", { workspace, name });

export const deleteTag = (id: number) => api.delete(`/tags/${id}/`);