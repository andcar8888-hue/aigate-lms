import { useState, type FormEvent } from 'react';
import { useAdminCourses } from '../../hooks/admin/useAdminCourses';
import { useAdminCategories } from '../../hooks/admin/useAdminCategories';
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
import type { AdminCourse } from '../../types/course';

interface FormState {
  title: string;
  content: string;
  status: 'draft' | 'publish';
  categoryIds: number[];
  videoId: string;
}

const emptyForm: FormState = {
  title: '',
  content: '',
  status: 'draft',
  categoryIds: [],
  videoId: '',
};

export default function AdminCoursesPage() {
  const { data: courses, isLoading, isError, create, update, remove } = useAdminCourses();
  const { data: categories } = useAdminCategories();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function startEdit(course: AdminCourse) {
    setEditingId(course.id);
    setForm({
      title: course.title,
      content: course.content,
      status: course.status === 'publish' ? 'publish' : 'draft',
      categoryIds: course.categories.map((c) => c.id),
      videoId: course.videoId ?? '',
    });
    setError(null);
    setShowForm(true);
  }

  function toggleCategory(id: number) {
    setForm((f) => ({
      ...f,
      categoryIds: f.categoryIds.includes(id)
        ? f.categoryIds.filter((c) => c !== id)
        : [...f.categoryIds, id],
    }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const input = {
      title: form.title,
      content: form.content,
      status: form.status,
      categoryIds: form.categoryIds,
      videoId: form.videoId || undefined,
    };
    try {
      if (editingId) await update.mutateAsync({ id: editingId, ...input });
      else await create.mutateAsync(input);
      setShowForm(false);
    } catch {
      setError('Could not save this course — WordPress may be unreachable (see PROGRESS.md).');
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Delete this course? This trashes it in WordPress.')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Courses</h1>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add course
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
            <label className={labelClass}>Description</label>
            <textarea
              rows={3}
              value={form.content}
              onChange={(e) => setForm({ ...form, content: e.target.value })}
              className={`mt-1 ${inputClass}`}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Status</label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as 'draft' | 'publish' })
                }
                className={`mt-1 ${inputClass}`}
              >
                <option value="draft">Draft</option>
                <option value="publish">Published</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>YouTube video ID (optional)</label>
              <input
                placeholder="e.g. dQw4w9WgXcQ"
                value={form.videoId}
                onChange={(e) => setForm({ ...form, videoId: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>

          {categories && categories.length > 0 && (
            <div>
              <label className={labelClass}>Categories</label>
              <div className="mt-1 flex flex-wrap gap-3">
                {categories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-1.5 text-sm text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.categoryIds.includes(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                    />
                    {cat.name}
                  </label>
                ))}
              </div>
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Create course'}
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
              <th className={thClass}>Status</th>
              <th className={thClass}>Categories</th>
              <th className={thClass}>Video</th>
              <th className={thClass}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td className={tdClass} colSpan={5}>
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td className={tdClass} colSpan={5}>
                  Couldn't load courses — WordPress may be unreachable (see PROGRESS.md).
                </td>
              </tr>
            )}
            {!isLoading && !isError && courses?.length === 0 && (
              <tr>
                <td className={tdClass} colSpan={5}>
                  No courses yet.
                </td>
              </tr>
            )}
            {courses?.map((course) => (
              <tr key={course.id}>
                <td className={tdClass}>{course.title}</td>
                <td className={`${tdClass} capitalize`}>{course.status}</td>
                <td className={tdClass}>{course.categories.map((c) => c.name).join(', ')}</td>
                <td className={tdClass}>{course.videoId ? 'Yes' : '—'}</td>
                <td className={`${tdClass} text-right`}>
                  <button type="button" onClick={() => startEdit(course)} className={editBtnClass}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(course.id)}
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
