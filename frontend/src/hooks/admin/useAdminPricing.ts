import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '../../lib/apiClient';
import type { PricingPackage } from '../../types/pricingPackage';

export interface PricingPackageInput {
  name: string;
  originalPriceCents: number;
  discountedPriceCents?: number | null;
  currency: string;
  badgeText?: string | null;
  isActive: boolean;
  sortOrder: number;
}

export function useAdminPricing() {
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ['admin', 'pricing'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ packages: PricingPackage[] }>(
        '/pricing-packages/admin',
      );
      return data.packages;
    },
    retry: false,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['admin', 'pricing'] });
    queryClient.invalidateQueries({ queryKey: ['pricing-packages'] });
  };

  const create = useMutation({
    mutationFn: (input: PricingPackageInput) => apiClient.post('/pricing-packages', input),
    onSuccess: invalidate,
  });

  const update = useMutation({
    mutationFn: ({ id, ...input }: Partial<PricingPackageInput> & { id: string }) =>
      apiClient.patch(`/pricing-packages/${id}`, input),
    onSuccess: invalidate,
  });

  const remove = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/pricing-packages/${id}`),
    onSuccess: invalidate,
  });

  return { ...query, create, update, remove };
}
