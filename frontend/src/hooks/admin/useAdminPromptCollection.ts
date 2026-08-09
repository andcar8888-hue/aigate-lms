import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { PromptCollectionItem } from '../../types/promptItem';

export interface PromptItemInput {
  title: string;
  content: string;
  category?: string | null;
  sortOrder: number;
  isActive: boolean;
}

export function useAdminPromptCollection() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'prompt-collection'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ items: PromptCollectionItem[] }>(
        '/prompt-collection/admin',
      );
      return data.items;
    },
    retry: false,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'prompt-collection'] });
    queryClient.invalidateQueries({ queryKey: ['prompt-collection'] });
  };

  const create = useMutation({
    mutationFn: (input: PromptItemInput) => apiClient.post('/prompt-collection', input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: Partial<PromptItemInput> & { id: string }) =>
      apiClient.patch(`/prompt-collection/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/prompt-collection/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
