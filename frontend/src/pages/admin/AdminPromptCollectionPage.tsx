import { useState, type FormEvent } from 'react';
import {
  useAdminPromptCollection,
  type PromptItemInput,
} from '../../hooks/admin/useAdminPromptCollection';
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
import type { PromptCollectionItem } from '../../types/promptItem';

const emptyForm: PromptItemInput = {
  title: '',
  content: '',
  category: '',
  sortOrder: 0,
  isActive: true,
};

export default function AdminPromptCollectionPage() {
  const { data: items, isLoading, isError, create, update, remove } = useAdminPromptCollection();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<PromptItemInput>(emptyForm);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(item: PromptCollectionItem) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      content: item.content,
      category: item.category ?? '',
      sortOrder: item.sort_order,
      isActive: item.is_active,
    });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (editingId) await update.mutateAsync({ id: editingId, ...form });
    else await create.mutateAsync(form);
    setShowForm(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this item?')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Master Prompt Collection</h1>
          <p className="mt-1 text-sm text-slate-500">
            Placeholder content model — exact shape not yet confirmed with the owner (see
            PROGRESS.md open question #3).
          </p>
        </div>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add item
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              <label className={labelClass}>Category (optional)</label>
              <input
                value={form.category ?? ''}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>
          <div>
            <label className={labelClass}>Content</label>
            <textarea
              required
              rows={4}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className={`mt-1 ${inputClass}`}
            />
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Create item'}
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
              <th className={thClass}>Category</th>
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
                  Couldn't load items.
                </td>
              </tr>
            )}
            {!isLoading && !isError && items?.length === 0 && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  No items yet.
                </td>
              </tr>
            )}
            {items?.map((item) => (
              <tr key={item.id}>
                <td className={tdClass}>{item.title}</td>
                <td className={tdClass}>{item.category}</td>
                <td className={tdClass}>{item.is_active ? 'Yes' : 'No'}</td>
                <td className={`${tdClass} text-right`}>
                  <button type="button" onClick={() => startEdit(item)} className={editBtnClass}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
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
