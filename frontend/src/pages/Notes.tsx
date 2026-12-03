import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useWorkspace } from "../context/WorkspaceContext";
import { listNotes, createNote, type Note, type Visibility } from "../api/notes";
import { listFolders, type Folder } from "../api/folders";
import { listTags, createTag, deleteTag, type Tag } from "../api/tags";
import { searchNotes, type SearchHit } from "../api/search";
import { apiError } from "../utils/errors";
import AppLayout from "../components/AppLayout";
import FolderTree, { type FolderSelection } from "../components/FolderTree";
import Highlight from "../components/Highlight";

const chip = (active: boolean) =>
  `px-3 py-1 rounded-full text-xs font-medium transition ${
    active
      ? "bg-[#3d342a] text-[#f5f1ea]"
      : "bg-white border border-[#e3dbcb] text-[#6b5f50] hover:bg-[#ece4d4]"
  }`;

export default function Notes() {
  const { currentWorkspace, canEdit } = useWorkspace();
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [folder, setFolder] = useState<FolderSelection>(null);
  const [tagId, setTagId] = useState<number | null>(null);
  const [title, setTitle] = useState("");
  const [visibility, setVisibility] = useState<Visibility>("PRIVATE");
  const [newTag, setNewTag] = useState("");
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [searching, setSearching] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  const wsId = currentWorkspace?.id;
  const searchActive = query.trim().length >= 2;
  const folderName = (id: number | null) => folders.find((f) => f.id === id)?.name;

  const loadOrganisation = () => {
    if (!wsId) return;
    listFolders(wsId).then((r) => setFolders(r.data));
    listTags(wsId).then((r) => setTags(r.data));
  };

  const loadNotes = () => {
    if (!wsId) return;
    listNotes(wsId, { folder: folder ?? undefined, tag: tagId ?? undefined })
      .then((r) => setNotes(r.data))
      .catch((err) => setError(apiError(err, "Could not load notes.")));
  };

  // switching workspace: clear the filters and reload folders and tags
  useEffect(() => {
    setFolder(null);
    setTagId(null);
    setQuery("");
    loadOrganisation();
  }, [wsId]);

  useEffect(loadNotes, [wsId, folder, tagId]);

  // search as you type, waiting 300 ms after the last key press
  useEffect(() => {
    if (!wsId || !searchActive) {
      setHits([]);
      setSearching(false);
      return;
    }
    let cancelled = false; // ignore answers that arrive after a newer search started
    setSearching(true);
    const handle = setTimeout(() => {
      searchNotes(query.trim(), wsId)
        .then((r) => !cancelled && setHits(r.data.results))
        .catch((err) => !cancelled && setError(apiError(err, "Search failed.")))
        .finally(() => !cancelled && setSearching(false));
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(handle);
    };
  }, [query, wsId]);

  const handleCreate = async () => {
    if (!title.trim() || !wsId || creating) return;
    setCreating(true);
    setError("");
    try {
      await createNote({
        workspace: wsId,
        title: title.trim(),
        content: "",
        visibility,
        folder: typeof folder === "number" ? folder : null,
      });
      setTitle("");
      loadNotes();
    } catch (err) {
      setError(apiError(err));
    } finally {
      setCreating(false);
    }
  };

  const handleAddTag = async () => {
    const name = newTag.trim();
    if (!name || !wsId) return;
    setError("");
    try {
      await createTag(wsId, name);
      setNewTag("");
      loadOrganisation();
    } catch (err) {
      setError(apiError(err));
    }
  };

  const handleDeleteTag = async (t: Tag) => {
    if (!confirm(`Delete the tag "${t.name}"? It is removed from every note.`)) return;
    try {
      await deleteTag(t.id);
      if (tagId === t.id) setTagId(null);
      loadOrganisation();
      loadNotes();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <AppLayout>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h1
          className="text-3xl font-semibold text-[#3d342a]"
          style={{ fontFamily: "'Playfair Display', serif" }}
        >
          Notes
        </h1>
        <div className="flex items-center gap-2">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleCreate()}
            placeholder="New note title"
            className="rounded-full border border-[#e3dbcb] bg-white px-4 py-2 text-sm text-[#3d342a] focus:outline-none focus:ring-2 focus:ring-[#3d342a]/30"
          />
          {canEdit && (
            <select
              value={visibility}
              onChange={(e) => setVisibility(e.target.value as Visibility)}
              className="rounded-full border border-[#e3dbcb] bg-white px-4 py-2 text-sm text-[#3d342a]"
            >
              <option value="PRIVATE">Private</option>
              <option value="SHARED">Shared</option>
            </select>
          )}
          <button
            onClick={handleCreate}
            disabled={creating}
            className="px-4 py-2 rounded-full text-sm font-medium bg-[#3d342a] text-[#f5f1ea] hover:bg-[#2a2319] disabled:opacity-60"
          >
            + New Note
          </button>
        </div>
      </div>

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search notes (at least 2 letters)"
        className="w-full rounded-full border border-[#e3dbcb] bg-white px-5 py-2.5 text-sm text-[#3d342a] focus:outline-none focus:ring-2 focus:ring-[#3d342a]/30"
      />
      {error && <p className="text-sm text-red-600 mt-3">{error}</p>}

      <div className="grid md:grid-cols-[240px_1fr] gap-8 mt-6">
        <aside className="space-y-8">
          {wsId && (
            <FolderTree
              workspaceId={wsId}
              folders={folders}
              selected={folder}
              onSelect={setFolder}
              canEdit={canEdit}
              onChanged={() => {
                loadOrganisation();
                loadNotes();
              }}
            />
          )}

          <div>
            <h3 className="text-xs uppercase tracking-wide text-[#9c8a6f] mb-2">Tags</h3>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => setTagId(null)} className={chip(tagId === null)}>
                All
              </button>
              {tags.map((t) => (
                <span key={t.id} className="inline-flex items-center">
                  <button
                    onClick={() => setTagId(tagId === t.id ? null : t.id)}
                    className={chip(tagId === t.id)}
                  >
                    #{t.name}
                  </button>
                  {canEdit && tagId === t.id && (
                    <button
                      onClick={() => handleDeleteTag(t)}
                      className="ml-1 text-xs text-red-600"
                      title="Delete this tag"
                    >
                      ×
                    </button>
                  )}
                </span>
              ))}
            </div>
            {canEdit && (
              <div className="flex gap-2 mt-3">
                <input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleAddTag()}
                  placeholder="New tag"
                  className="flex-1 min-w-0 rounded-full border border-[#e3dbcb] bg-white px-3 py-1.5 text-xs text-[#3d342a] focus:outline-none focus:ring-2 focus:ring-[#3d342a]/30"
                />
                <button
                  onClick={handleAddTag}
                  className="px-3 py-1.5 rounded-full text-xs font-medium bg-[#3d342a] text-[#f5f1ea] hover:bg-[#2a2319]"
                >
                  +
                </button>
              </div>
            )}
          </div>
        </aside>

        <section>
          {searchActive ? (
            <>
              <div className="flex items-center justify-between mb-4 text-sm text-[#9c8a6f]">
                <span>
                  {searching ? "Searching..." : `${hits.length} result(s) for "${query.trim()}"`}
                </span>
                <button onClick={() => setQuery("")} className="hover:text-[#3d342a]">
                  Clear search
                </button>
              </div>
              {!searching && hits.length === 0 ? (
                <p className="text-[#9c8a6f]">No notes match your search.</p>
              ) : (
                <ul className="space-y-3">
                  {hits.map((h) => (
                    <li key={h.id}>
                      <Link
                        to={`/notes/${h.id}`}
                        className="block bg-white/70 border border-[#e3dbcb] rounded-2xl p-5 hover:shadow-md transition"
                      >
                        <p className="font-semibold text-[#3d342a]">{h.title}</p>
                        <p className="text-sm text-[#6b5f50] mt-1">
                          <Highlight html={h.snippet} />
                        </p>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : notes.length === 0 ? (
            <p className="text-[#9c8a6f]">No notes here yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-5">
              {notes.map((n) => (
                <Link
                  key={n.id}
                  to={`/notes/${n.id}`}
                  className="bg-white/70 border border-[#e3dbcb] rounded-2xl p-5 hover:shadow-md transition"
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                        n.visibility === "SHARED"
                          ? "bg-green-100 text-green-700"
                          : "bg-[#ece4d4] text-[#6b5f50]"
                      }`}
                    >
                      {n.visibility === "SHARED" ? "Shared" : "Private"}
                    </span>
                    {n.folder && (
                      <span className="text-xs text-[#9c8a6f]">in {folderName(n.folder)}</span>
                    )}
                  </div>
                  <h3 className="font-semibold text-[#3d342a] mb-1 truncate">{n.title}</h3>
                  <p className="text-sm text-[#6b5f50] line-clamp-3">
                    {n.content || "No content yet."}
                  </p>
                  {n.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {n.tags.map((t) => (
                        <span
                          key={t.id}
                          className="text-xs px-2 py-0.5 rounded-full bg-[#f5f1ea] border border-[#e3dbcb] text-[#6b5f50]"
                        >
                          #{t.name}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-[#9c8a6f] mt-3">
                    Updated {new Date(n.updated_at).toLocaleDateString()}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}