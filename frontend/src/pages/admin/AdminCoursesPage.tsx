import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAdminCourses } from '../../hooks/admin/useAdminCourses';
import { useAdminCategories } from '../../hooks/admin/useAdminCategories';
import { toUploadUrl } from '../../lib/apiClient';
import { uploadImage } from '../../lib/uploads';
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
import type { Course } from '../../types/course';

interface FormState {
  title: string;
  content: string;
  status: 'draft' | 'publish';
  categoryIds: string[];
  featuredImage: string | null;
  certificateImage: string | null;
}

const emptyForm: FormState = {
  title: '',
  content: '',
  status: 'draft',
  categoryIds: [],
  featuredImage: null,
  certificateImage: null,
};

export default function AdminCoursesPage() {
  const { data: courses, isLoading, isError, create, update, remove } = useAdminCourses();
  const { data: categories } = useAdminCategories();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [certImageUploading, setCertImageUploading] = useState(false);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function startEdit(course: Course) {
    setEditingId(course.id);
    setForm({
      title: course.title,
      content: course.content,
      status: course.status === 'publish' ? 'publish' : 'draft',
      categoryIds: course.categories.map((c) => c.id),
      featuredImage: course.featured_image,
      certificateImage: course.certificate_image,
    });
    setError(null);
    setShowForm(true);
  }

  async function handleImageFile(file: File) {
    setImageUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, featuredImage: url }));
    } catch {
      setError('Image upload failed — please try again.');
    } finally {
      setImageUploading(false);
    }
  }

  async function handleCertImageFile(file: File) {
    setCertImageUploading(true);
    setError(null);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, certificateImage: url }));
    } catch {
      setError('Certificate image upload failed — please try again.');
    } finally {
      setCertImageUploading(false);
    }
  }

  function toggleCategory(id: string) {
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
      featuredImage: form.featuredImage,
      certificateImage: form.certificateImage,
    };
    try {
      if (editingId) await update.mutateAsync({ id: editingId, ...input });
      else await create.mutateAsync(input);
      setShowForm(false);
    } catch {
      setError('Could not save this course — please try again.');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this course? This also deletes all of its lessons.')) return;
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
            <label className={labelClass}>Featured image</label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageFile(file);
              }}
              className="mt-1 block text-sm text-slate-600"
            />
            {imageUploading && <p className="mt-1 text-xs text-slate-400">Uploading…</p>}
            {form.featuredImage && !imageUploading && (
              <img
                src={toUploadUrl(form.featuredImage)}
                alt=""
                className="mt-2 h-24 w-40 rounded-md object-cover"
              />
            )}
          </div>
          <div>
            <label className={labelClass}>Certificate image (optional)</label>
            <p className="mt-0.5 text-xs text-slate-400">
              Shown locked to students until they complete every lesson, then unlocked with a
              "Request Your Certificate" button.
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleCertImageFile(file);
              }}
              className="mt-1 block text-sm text-slate-600"
            />
            {certImageUploading && <p className="mt-1 text-xs text-slate-400">Uploading…</p>}
            {form.certificateImage && !certImageUploading && (
              <img
                src={toUploadUrl(form.certificateImage)}
                alt=""
                className="mt-2 h-24 w-40 rounded-md object-cover"
              />
            )}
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

          <div>
            <label className={labelClass}>Status</label>
            <select
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as 'draft' | 'publish' })}
              className={`mt-1 max-w-xs ${inputClass}`}
            >
              <option value="draft">Draft</option>
              <option value="publish">Published</option>
            </select>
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
              disabled={create.isPending || update.isPending || imageUploading || certImageUploading}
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
              <th className={thClass}>Lessons</th>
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
                  Couldn't load courses — please try again.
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
                <td className={tdClass}>{course.lesson_count}</td>
                <td className={`${tdClass} text-right`}>
                  <Link to={`/admin/courses/${course.id}/lessons`} className={editBtnClass}>
                    Lessons
                  </Link>
                  <button
                    type="button"
                    onClick={() => startEdit(course)}
                    className={`${editBtnClass} ml-3`}
                  >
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
