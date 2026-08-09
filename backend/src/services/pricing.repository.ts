import { pool } from '../db/pool.js';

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

export async function listActivePackages(): Promise<PricingPackage[]> {
  const { rows } = await pool.query<PricingPackage>(
    'SELECT * FROM pricing_packages WHERE is_active = true ORDER BY sort_order, created_at',
  );
  return rows;
}

export async function listAllPackages(): Promise<PricingPackage[]> {
  const { rows } = await pool.query<PricingPackage>(
    'SELECT * FROM pricing_packages ORDER BY sort_order, created_at',
  );
  return rows;
}

export async function createPackage(input: {
  name: string;
  originalPriceCents: number;
  discountedPriceCents: number | null;
  currency: string;
  badgeText: string | null;
  isActive: boolean;
  sortOrder: number;
}): Promise<PricingPackage> {
  const { rows } = await pool.query<PricingPackage>(
    `INSERT INTO pricing_packages
       (name, original_price_cents, discounted_price_cents, currency, badge_text, is_active, sort_order)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      input.name,
      input.originalPriceCents,
      input.discountedPriceCents,
      input.currency,
      input.badgeText,
      input.isActive,
      input.sortOrder,
    ],
  );
  return rows[0];
}

export async function updatePackage(
  id: string,
  input: Partial<{
    name: string;
    originalPriceCents: number;
    discountedPriceCents: number | null;
    currency: string;
    badgeText: string | null;
    isActive: boolean;
    sortOrder: number;
  }>,
): Promise<PricingPackage | null> {
  const { rows } = await pool.query<PricingPackage>(
    `UPDATE pricing_packages SET
       name = COALESCE($2, name),
       original_price_cents = COALESCE($3, original_price_cents),
       discounted_price_cents = COALESCE($4, discounted_price_cents),
       currency = COALESCE($5, currency),
       badge_text = COALESCE($6, badge_text),
       is_active = COALESCE($7, is_active),
       sort_order = COALESCE($8, sort_order),
       updated_at = now()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.name,
      input.originalPriceCents,
      input.discountedPriceCents,
      input.currency,
      input.badgeText,
      input.isActive,
      input.sortOrder,
    ],
  );
  return rows[0] ?? null;
}

export async function deletePackage(id: string): Promise<boolean> {
  const { rowCount } = await pool.query('DELETE FROM pricing_packages WHERE id = $1', [id]);
  return (rowCount ?? 0) > 0;
}
