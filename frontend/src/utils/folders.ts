import type { Folder } from "../api/folders";

export interface FolderNode {
  folder: Folder;
  depth: number;
}

export function flattenFolders(folders: Folder[]): FolderNode[] {
  const children = new Map<number | null, Folder[]>();
  folders.forEach((f) => children.set(f.parent, [...(children.get(f.parent) ?? []), f]));
  const out: FolderNode[] = [];
  const walk = (parent: number | null, depth: number) => {
    (children.get(parent) ?? [])
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((f) => {
        out.push({ folder: f, depth });
        walk(f.id, depth + 1);
      });
  };
  walk(null, 0);
  return out;
}