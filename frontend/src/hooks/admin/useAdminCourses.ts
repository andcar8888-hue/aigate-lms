import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { Course } from '../../types/course';

export interface CourseInput {
  title: string;
  content?: string;
  status?: 'draft' | 'publish';
  categoryIds?: string[];
  featuredImage?: string | null;
  certificateImage?: string | null;
}

export function useAdminCourses() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'courses'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ courses: Course[] }>('/courses/admin');
      return data.courses;
    },
    retry: false,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'courses'] });
    queryClient.invalidateQueries({ queryKey: ['courses'] });
  };

  const create = useMutation({
    mutationFn: (input: CourseInput) => apiClient.post('/courses', input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: Partial<CourseInput> & { id: string }) =>
      apiClient.patch(`/courses/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/courses/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
