import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { PublicUser } from '../../context/authContextValue';

export interface CreateUserInput {
  email: string;
  password: string;
  name: string;
  role: 'admin' | 'student';
}

export interface UpdateUserInput {
  email?: string;
  password?: string;
  name?: string;
  role?: 'admin' | 'student';
}

export function useAdminUsers() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'users'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ users: PublicUser[] }>('/users');
      return data.users;
    },
    retry: false,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['admin', 'users'] });

  const create = useMutation({
    mutationFn: (input: CreateUserInput) => apiClient.post('/users', input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: UpdateUserInput & { id: string }) =>
      apiClient.patch(`/users/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/users/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
