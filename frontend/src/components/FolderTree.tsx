import { useState } from "react";
import { createFolder, deleteFolder, renameFolder, type Folder } from "../api/folders";
import { apiError } from "../utils/errors";
import { flattenFolders } from "../utils/folders";

export type FolderSelection = null | "none" | number; // null means "every note"

export default function FolderTree({
  workspaceId,
  folders,
  selected,
  onSelect,
  canEdit,
  onChanged,
}: {
  workspaceId: number;
  folders: Folder[];
  selected: FolderSelection;
  onSelect: (s: FolderSelection) => void;
  canEdit: boolean;
  onChanged: () => void;
}) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const current = typeof selected === "number" ? folders.find((f) => f.id === selected) : undefined;

  const run = async (action: () => Promise<unknown>) => {
    setError("");
    try {
      await action();
      onChanged();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const add = () => {
    const n = name.trim();
    if (!n) return;
    run(async () => {
      // a new folder goes inside the selected folder, or at the top level otherwise
      await createFolder({ workspace: workspaceId, name: n, parent: current?.id ?? null });
      setName("");
    });
  };

  const row = (active: boolean) =>
    `w-full text-left px-3 py-1.5 rounded-lg text-sm transition ${
      active ? "bg-[#3d342a] text-[#f5f1ea]" : "text-[#6b5f50] hover:bg-[#ece4d4]"
    }`;

  return (
    <div>
      <h3 className="text-xs uppercase tracking-wide text-[#9c8a6f] mb-2">Folders</h3>
      <div className="space-y-1">
        <button className={row(selected === null)} onClick={() => onSelect(null)}>
          All notes
        </button>
        <button className={row(selected === "none")} onClick={() => onSelect("none")}>
          Unfiled
        </button>
        {flattenFolders(folders).map(({ folder, depth }) => (
          <button
            key={folder.id}
            className={row(selected === folder.id)}
            style={{ paddingLeft: 12 + depth * 16 }}
            onClick={() => onSelect(folder.id)}
          >
            {folder.name}
          </button>
        ))}
      </div>

      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}

      {canEdit && (
        <>
          {current && (
            <div className="flex gap-3 mt-3 text-xs">
              <button
                onClick={() => {
                  const next = window.prompt("Rename folder", current.name)?.trim();
                  if (next && next !== current.name) run(() => renameFolder(current.id, next));
                }}
                className="text-[#3d342a] hover:underline"
              >
                Rename
              </button>
              <button
                onClick={() => {
                  if (
                    confirm(
                      `Delete "${current.name}"? Its subfolders are deleted too. Notes inside are kept and become unfiled.`
                    )
                  )
                    run(async () => {
                      await deleteFolder(current.id);
                      onSelect(null);
                    });
                }}
                className="text-red-600 hover:underline"
              >
                Delete
              </button>
            </div>
          )}
          <div className="flex gap-2 mt-3">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && add()}
              placeholder={current ? `New folder in ${current.name}` : "New folder"}
              className="flex-1 min-w-0 rounded-full border border-[#e3dbcb] bg-white px-3 py-1.5 text-xs text-[#3d342a] focus:outline-none focus:ring-2 focus:ring-[#3d342a]/30"
            />
            <button
              onClick={add}
              className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#3d342a] text-[#f5f1ea] hover:bg-[#2a2319]"
            >
              +
            </button>
          </div>
        </>
      )}
    </div>
  );
}