import { useEffect, useState } from "react";
import { listFolders, type Folder } from "../api/folders";
import { listTags, createTag, type Tag } from "../api/tags";
import { useWorkspace } from "../context/WorkspaceContext";
import { canEditRole } from "../utils/roles";
import { flattenFolders } from "../utils/folders";
import { apiError } from "../utils/errors";

export default function NoteOrganizer({
  workspaceId,
  folderId,
  tagIds,
  onFolder,
  onTags,
  disabled,
}: {
  workspaceId: number;
  folderId: number | null;
  tagIds: number[];
  onFolder: (id: number | null) => void;
  onTags: (ids: number[]) => void;
  disabled: boolean;
}) {
  const { workspaces } = useWorkspace();
  const [folders, setFolders] = useState<Folder[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [newTag, setNewTag] = useState("");
  const [error, setError] = useState("");
  const canCreate = canEditRole(workspaces.find((w) => w.id === workspaceId)?.my_role);

  useEffect(() => {
    listFolders(workspaceId).then((r) => setFolders(r.data));
    listTags(workspaceId).then((r) => setTags(r.data));
  }, [workspaceId]);

  const toggle = (id: number) =>
    onTags(tagIds.includes(id) ? tagIds.filter((x) => x !== id) : [...tagIds, id]);

  const addTag = async () => {
    const name = newTag.trim();
    if (!name) return;
    setError("");
    try {
      const res = await createTag(workspaceId, name);
      setTags([...tags, res.data]);
      onTags([...tagIds, res.data.id]);
      setNewTag("");
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <div className="mt-4 bg-white/70 border border-[#e3dbcb] rounded-2xl p-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="text-sm text-[#6b5f50]">Folder</label>
        <select
          value={folderId ?? ""}
          disabled={disabled}
          onChange={(e) => onFolder(e.target.value ? Number(e.target.value) : null)}
          className="rounded-full border border-[#e3dbcb] bg-white px-3 py-1 text-sm text-[#3d342a] disabled:opacity-60"
        >
          <option value="">No folder</option>
          {flattenFolders(folders).map(({ folder, depth }) => (
            <option key={folder.id} value={folder.id}>
              {"— ".repeat(depth)}
              {folder.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2 mt-3">
        <span className="text-sm text-[#6b5f50]">Tags</span>
        {tags.length === 0 && <span className="text-xs text-[#9c8a6f]">No tags yet.</span>}
        {tags.map((t) => (
          <button
            type="button"
            key={t.id}
            disabled={disabled}
            onClick={() => toggle(t.id)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition disabled:opacity-60 ${
              tagIds.includes(t.id)
                ? "bg-[#3d342a] text-[#f5f1ea]"
                : "bg-white border border-[#e3dbcb] text-[#6b5f50] hover:bg-[#ece4d4]"
            }`}
          >
            #{t.name}
          </button>
        ))}
      </div>

      {canCreate && !disabled && (
        <div className="flex gap-2 mt-3">
          <input
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && addTag()}
            placeholder="New tag"
            className="rounded-full border border-[#e3dbcb] bg-white px-3 py-1 text-xs text-[#3d342a] focus:outline-none focus:ring-2 focus:ring-[#3d342a]/30"
          />
          <button
            type="button"
            onClick={addTag}
            className="px-3 py-1 rounded-full text-xs font-medium border border-[#e3dbcb] text-[#3d342a] hover:bg-[#ece4d4]"
          >
            + Add tag
          </button>
        </div>
      )}
      {error && <p className="text-xs text-red-600 mt-2">{error}</p>}
    </div>
  );
}