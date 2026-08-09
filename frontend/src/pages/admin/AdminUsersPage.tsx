import { useState, type FormEvent } from 'react';
import { useAdminUsers, type CreateUserInput } from '../../hooks/admin/useAdminUsers';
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
import type { PublicUser } from '../../context/authContextValue';
import { useAuth } from '../../hooks/useAuth';

const emptyForm: CreateUserInput = { email: '', password: '', name: '', role: 'student' };

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const { data: users, isLoading, create, update, remove } = useAdminUsers();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CreateUserInput>(emptyForm);
  const [error, setError] = useState<string | null>(null);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function startEdit(user: PublicUser) {
    setEditingId(user.id);
    setForm({ email: user.email, password: '', name: user.name, role: user.role });
    setError(null);
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      if (editingId) {
        await update.mutateAsync({
          id: editingId,
          email: form.email,
          name: form.name,
          role: form.role,
          password: form.password || undefined,
        });
      } else {
        await create.mutateAsync(form);
      }
      setShowForm(false);
    } catch (err) {
      const data = (err as { response?: { data?: { error?: unknown } } })?.response?.data?.error;
      setError(typeof data === 'string' ? data : 'Could not save this user.');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this user? This cannot be undone.')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Users</h1>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add user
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
              <label className={labelClass}>Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>
                Password {editingId && '(leave blank to keep current)'}
              </label>
              <input
                type="password"
                required={!editingId}
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value as 'admin' | 'student' })}
                className={`mt-1 ${inputClass}`}
              >
                <option value="student">Student</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Create user'}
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
              <th className={thClass}>Name</th>
              <th className={thClass}>Email</th>
              <th className={thClass}>Role</th>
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
            {users?.map((user) => (
              <tr key={user.id}>
                <td className={tdClass}>{user.name}</td>
                <td className={tdClass}>{user.email}</td>
                <td className={`${tdClass} capitalize`}>{user.role}</td>
                <td className={`${tdClass} text-right`}>
                  <button type="button" onClick={() => startEdit(user)} className={editBtnClass}>
                    Edit
                  </button>
                  {user.id !== currentUser?.id && (
                    <button
                      type="button"
                      onClick={() => handleDelete(user.id)}
                      className={`${dangerBtnClass} ml-3`}
                    >
                      Delete
                    </button>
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
