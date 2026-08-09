import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { Announcement } from '../../types/announcement';

export interface AnnouncementInput {
  title: string;
  body: string;
  isActive: boolean;
}

export function useAdminAnnouncements() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'announcements'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ announcements: Announcement[] }>(
        '/announcements/admin',
      );
      return data.announcements;
    },
    retry: false,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'announcements'] });
    queryClient.invalidateQueries({ queryKey: ['announcements'] });
  };

  const create = useMutation({
    mutationFn: (input: AnnouncementInput) => apiClient.post('/announcements', input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: Partial<AnnouncementInput> & { id: string }) =>
      apiClient.patch(`/announcements/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/announcements/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
