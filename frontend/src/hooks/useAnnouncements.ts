import { useQuery } from '@tanstack/react-query';
import { apiClient } from '../lib/apiClient';
import type { Announcement } from '../types/announcement';

export function useAnnouncements() {
  return useQuery({
    queryKey: ['announcements'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ announcements: Announcement[] }>('/announcements');
      return data.announcements;
    },
  });
}
