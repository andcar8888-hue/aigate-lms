import { useState, type FormEvent } from 'react';
import {
  useAdminAnnouncements,
  type AnnouncementInput,
} from '../../hooks/admin/useAdminAnnouncements';
import {
  dangerBtnClass,
  editBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../components/admin/adminUi';
import type { Announcement } from '../../types/announcement';

const emptyForm: AnnouncementInput = { title: '', body: '', isActive: true };

export default function AdminAnnouncementsPage() {
  const {
    data: announcements,
    isLoading,
    isError,
    create,
    update,
    remove,
  } = useAdminAnnouncements();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<AnnouncementInput>(emptyForm);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(a: Announcement) {
    setEditingId(a.id);
    setForm({ title: a.title, body: a.body, isActive: a.is_active });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (editingId) await update.mutateAsync({ id: editingId, ...form });
    else await create.mutateAsync(form);
    setShowForm(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this announcement?')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Announcements</h1>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add announcement
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div>
            <label className={labelClass}>Title</label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <div>
            <label className={labelClass}>Body</label>
            <textarea
              required
              rows={3}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active (visible on student dashboard)
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Create announcement'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className={`mt-4 ${tableWrapClass}`}>
        <table className="w-full">
          <thead className="border-b border-slate-200">
            <tr>
              <th className={thClass}>Title</th>
              <th className={thClass}>Body</th>
              <th className={thClass}>Active</th>
              <th className={thClass}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  Couldn't load announcements.
                </td>
              </tr>
            )}
            {!isLoading && !isError && announcements?.length === 0 && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  No announcements yet.
                </td>
              </tr>
            )}
            {announcements?.map((a) => (
              <tr key={a.id}>
                <td className={tdClass}>{a.title}</td>
                <td className={`${tdClass} max-w-xs truncate`}>{a.body}</td>
                <td className={tdClass}>{a.is_active ? 'Yes' : 'No'}</td>
                <td className={`${tdClass} text-right`}>
                  <button type="button" onClick={() => startEdit(a)} className={editBtnClass}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(a.id)}
                    className={`${dangerBtnClass} ml-3`}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
