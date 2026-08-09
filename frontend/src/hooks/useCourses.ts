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
    // A 500 here means the WordPress companion plugin isn't reachable — retrying
    // won't fix that, so fail fast instead of leaving the section blank for
    // several seconds of exponential backoff.
    retry: false,
  });
}
