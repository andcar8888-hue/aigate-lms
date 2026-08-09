import { useState, type FormEvent } from 'react';
import { useAdminCategories } from '../../hooks/admin/useAdminCategories';
import {
  dangerBtnClass,
  editBtnClass,
  inputClass,
  primaryBtnClass,
  secondaryBtnClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../components/admin/adminUi';

export default function AdminCategoriesPage() {
  const { data: categories, isLoading, isError, create, update, remove } = useAdminCategories();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [newName, setNewName] = useState('');
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await create.mutateAsync(newName);
      setNewName('');
    } catch {
      setError('Could not create this category — WordPress may be unreachable.');
    }
  }

  async function handleRename(id: number) {
    setError(null);
    try {
      await update.mutateAsync({ id, name });
      setEditingId(null);
    } catch {
      setError('Could not rename this category.');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this category?')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-900">Categories</h1>

      <form onSubmit={handleCreate} className="mt-4 flex gap-2">
        <input
          required
          placeholder="New category name"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          className={`max-w-xs ${inputClass}`}
        />
        <button type="submit" disabled={create.isPending} className={primaryBtnClass}>
          Add
        </button>
      </form>

      {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

      <div className={`mt-4 ${tableWrapClass}`}>
        <table className="w-full">
          <thead className="border-b border-slate-200">
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Slug</th>
              <th className={thClass}>Courses</th>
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
                  Couldn't load categories — WordPress may be unreachable (see PROGRESS.md).
                </td>
              </tr>
            )}
            {!isLoading && !isError && categories?.length === 0 && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  No categories yet.
                </td>
              </tr>
            )}
            {categories?.map((cat) => (
              <tr key={cat.id}>
                <td className={tdClass}>
                  {editingId === cat.id ? (
                    <input
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className={inputClass}
                    />
                  ) : (
                    cat.name
                  )}
                </td>
                <td className={tdClass}>{cat.slug}</td>
                <td className={tdClass}>{cat.count ?? 0}</td>
                <td className={`${tdClass} text-right`}>
                  {editingId === cat.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => handleRename(cat.id)}
                        className={editBtnClass}
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className={`${secondaryBtnClass} ml-3 px-2 py-1`}
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(cat.id);
                          setName(cat.name);
                        }}
                        className={editBtnClass}
                      >
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat.id)}
                        className={`${dangerBtnClass} ml-3`}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
