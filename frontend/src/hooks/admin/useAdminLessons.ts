import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { AdminLesson, AttachmentType } from '../../types/lesson';

export interface LessonInput {
  title: string;
  featuredImage: string;
  videoId: string;
  attachmentType: AttachmentType;
  attachmentPdfPath?: string;
  attachmentLinkUrl?: string;
}

export function useAdminLessons(courseId: string) {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'lessons', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ lessons: AdminLesson[] }>(
        `/courses/${courseId}/lessons`,
      );
      return data.lessons;
    },
    enabled: Boolean(courseId),
    retry: false,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'lessons', courseId] });
    queryClient.invalidateQueries({ queryKey: ['lessons', courseId] });
    queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
    queryClient.invalidateQueries({ queryKey: ['courses'] });
  };

  const create = useMutation({
    mutationFn: (input: LessonInput) => apiClient.post(`/courses/${courseId}/lessons`, input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: Partial<LessonInput> & { id: string }) =>
      apiClient.patch(`/lessons/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/lessons/${id}`),
    onSuccess: invalidate,
  });

  const reorder = useMutation({
    mutationFn: (lessonIds: string[]) =>
      apiClient.put(`/courses/${courseId}/lessons/reorder`, { lessonIds }),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove, reorder };
}
