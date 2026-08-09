import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import type { Lesson } from '../types/lesson';

export function useLessons(courseId: string) {
  return useQuery({
    queryKey: ['lessons', courseId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ lessons: Lesson[] }>(`/courses/${courseId}/lessons`);
      return data.lessons;
    },
    enabled: Boolean(courseId),
  });
}
