import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiClient, toUploadUrl } from '../../lib/apiClient';
import { extractYoutubeId } from '../../lib/youtube';
import { uploadLessonImage, uploadLessonPdf } from '../../lib/uploads';
import { useAdminLessons, type LessonInput } from '../../hooks/admin/useAdminLessons';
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
import type { AdminLesson, AttachmentType } from '../../types/lesson';
import type { Course } from '../../types/course';

interface FormState {
  title: string;
  featuredImage: string;
  videoInput: string;
  attachmentType: AttachmentType;
  attachmentPdfPath: string;
  attachmentLinkUrl: string;
}

const emptyForm: FormState = {
  title: '',
  featuredImage: '',
  videoInput: '',
  attachmentType: 'none',
  attachmentPdfPath: '',
  attachmentLinkUrl: '',
};

export default function AdminLessonsPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const id = courseId as string;

  const courseQuery = useQuery({
    queryKey: ['course', id],
    queryFn: async () => {
      const { data } = await apiClient.get<{ course: Course }>(`/courses/${id}`);
      return data.course;
    },
    retry: false,
  });

  const { data: lessons, isLoading, isError, create, update, remove, reorder } =
    useAdminLessons(id);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [pdfUploading, setPdfUploading] = useState(false);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError(null);
    setShowForm(true);
  }

  function startEdit(lesson: AdminLesson) {
    setEditingId(lesson.id);
    setForm({
      title: lesson.title,
      featuredImage: lesson.featured_image,
      videoInput: lesson.video_id ?? '',
      attachmentType: lesson.attachment_type,
      attachmentPdfPath: lesson.attachment_pdf_path ?? '',
      attachmentLinkUrl: lesson.attachment_link_url ?? '',
    });
    setError(null);
    setShowForm(true);
  }

  async function handleImageFile(file: File) {
    setImageUploading(true);
    setError(null);
    try {
      const url = await uploadLessonImage(file);
      setForm((f) => ({ ...f, featuredImage: url }));
    } catch {
      setError('Image upload failed — please try again.');
    } finally {
      setImageUploading(false);
    }
  }

  async function handlePdfFile(file: File) {
    setPdfUploading(true);
    setError(null);
    try {
      const url = await uploadLessonPdf(file);
      setForm((f) => ({ ...f, attachmentPdfPath: url }));
    } catch {
      setError('PDF upload failed — please try again.');
    } finally {
      setPdfUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const videoId = extractYoutubeId(form.videoInput);
    if (!videoId) {
      setError('Enter a valid YouTube video ID or URL.');
      return;
    }
    if (!form.featuredImage) {
      setError('Upload a featured image.');
      return;
    }
    if (form.attachmentType === 'pdf' && !form.attachmentPdfPath) {
      setError('Upload a PDF, or switch the attachment type to None.');
      return;
    }
    if (form.attachmentType === 'link' && !form.attachmentLinkUrl.trim()) {
      setError('Enter a link URL, or switch the attachment type to None.');
      return;
    }

    const input: LessonInput = {
      title: form.title,
      featuredImage: form.featuredImage,
      videoId,
      attachmentType: form.attachmentType,
      attachmentPdfPath: form.attachmentType === 'pdf' ? form.attachmentPdfPath : undefined,
      attachmentLinkUrl: form.attachmentType === 'link' ? form.attachmentLinkUrl.trim() : undefined,
    };

    try {
      if (editingId) await update.mutateAsync({ id: editingId, ...input });
      else await create.mutateAsync(input);
      setShowForm(false);
    } catch {
      setError('Could not save this lesson — please try again.');
    }
  }

  async function handleDelete(lessonId: string) {
    if (!confirm('Delete this lesson?')) return;
    await remove.mutateAsync(lessonId);
  }

  function move(index: number, direction: -1 | 1) {
    if (!lessons) return;
    const target = index + direction;
    if (target < 0 || target >= lessons.length) return;
    const ids = lessons.map((l) => l.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    reorder.mutate(ids);
  }

  return (
    <div>
      <Link to="/admin/courses" className="text-sm text-brand-600 hover:underline">
        &larr; Back to courses
      </Link>

      <div className="mt-2 flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">
          Lessons{courseQuery.data ? ` — ${courseQuery.data.title}` : ''}
        </h1>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add lesson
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
                className="mt-2 h-20 w-32 rounded-md object-cover"
              />
            )}
          </div>

          <div>
            <label className={labelClass}>YouTube video ID or URL</label>
            <input
              required
              value={form.videoInput}
              onChange={(e) => setForm({ ...form, videoInput: e.target.value })}
              placeholder="https://youtu.be/… or bare video ID"
              className={`mt-1 ${inputClass}`}
            />
          </div>

          <div>
            <label className={labelClass}>Attachment</label>
            <select
              value={form.attachmentType}
              onChange={(e) =>
                setForm({ ...form, attachmentType: e.target.value as AttachmentType })
              }
              className={`mt-1 max-w-xs ${inputClass}`}
            >
              <option value="none">None</option>
              <option value="pdf">PDF upload</option>
              <option value="link">External link</option>
            </select>
          </div>

          {form.attachmentType === 'pdf' && (
            <div>
              <label className={labelClass}>PDF file</label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handlePdfFile(file);
                }}
                className="mt-1 block text-sm text-slate-600"
              />
              {pdfUploading && <p className="mt-1 text-xs text-slate-400">Uploading…</p>}
              {form.attachmentPdfPath && !pdfUploading && (
                <p className="mt-1 text-xs text-slate-500">Uploaded ✓</p>
              )}
            </div>
          )}

          {form.attachmentType === 'link' && (
            <div>
              <label className={labelClass}>Link URL</label>
              <input
                value={form.attachmentLinkUrl}
                onChange={(e) => setForm({ ...form, attachmentLinkUrl: e.target.value })}
                placeholder="https://…"
                className={`mt-1 ${inputClass}`}
              />
            </div>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending || imageUploading || pdfUploading}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Add lesson'}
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
              <th className={thClass}></th>
              <th className={thClass}>Title</th>
              <th className={thClass}>Attachment</th>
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
                  Couldn't load lessons.
                </td>
              </tr>
            )}
            {!isLoading && !isError && lessons?.length === 0 && (
              <tr>
                <td className={tdClass} colSpan={4}>
                  No lessons yet.
                </td>
              </tr>
            )}
            {lessons?.map((lesson, index) => (
              <tr key={lesson.id}>
                <td className={tdClass}>
                  <img
                    src={toUploadUrl(lesson.featured_image)}
                    alt=""
                    className="h-10 w-16 rounded object-cover"
                  />
                </td>
                <td className={tdClass}>{lesson.title}</td>
                <td className={`${tdClass} capitalize`}>{lesson.attachment_type}</td>
                <td className={`${tdClass} text-right`}>
                  <button
                    type="button"
                    onClick={() => move(index, -1)}
                    disabled={index === 0 || reorder.isPending}
                    className={`${editBtnClass} disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    Up
                  </button>
                  <button
                    type="button"
                    onClick={() => move(index, 1)}
                    disabled={index === (lessons?.length ?? 0) - 1 || reorder.isPending}
                    className={`${editBtnClass} ml-3 disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    Down
                  </button>
                  <button
                    type="button"
                    onClick={() => startEdit(lesson)}
                    className={`${editBtnClass} ml-3`}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(lesson.id)}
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
