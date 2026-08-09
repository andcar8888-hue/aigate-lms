import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { Category } from '../../types/category';

export function useAdminCategories() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ categories: Category[] }>('/categories');
      return data.categories;
    },
    retry: false,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] });

  const create = useMutation({
    mutationFn: (name: string) => apiClient.post('/categories', { name }),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      apiClient.patch(`/categories/${id}`, { name }),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: number) => apiClient.delete(`/categories/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
