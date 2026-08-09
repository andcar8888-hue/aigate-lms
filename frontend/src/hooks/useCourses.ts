import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import type { Course } from '../types/course';

export function useCourses() {
  return useQuery({
    queryKey: ['courses'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ courses: Course[] }>('/courses');
      return data.courses;
    },
    retry: false,
  });
}
