export interface PricingPackage {
  id: string;
  name: string;
  original_price_cents: number;
  discounted_price_cents: number | null;
  currency: string;
  badge_text: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
}
