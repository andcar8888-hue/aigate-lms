import { useState, type FormEvent } from 'react';
import { useAdminPricing, type PricingPackageInput } from '../../hooks/admin/useAdminPricing';
import {
  dangerBtnClass,
  editBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
  tableWrapClass,
  tdClass,
  thClass,
} from '../../components/admin/adminUi';
import type { PricingPackage } from '../../types/pricingPackage';

interface FormState {
  name: string;
  originalPrice: string;
  discountedPrice: string;
  currency: string;
  badgeText: string;
  isActive: boolean;
  sortOrder: string;
}

const emptyForm: FormState = {
  name: '',
  originalPrice: '',
  discountedPrice: '',
  currency: 'LKR',
  badgeText: '',
  isActive: true,
  sortOrder: '0',
};

function formatMoney(cents: number, currency: string): string {
  return `${currency} ${(cents / 100).toLocaleString(undefined, { minimumFractionDigits: 0 })}`;
}

export default function AdminPricingPage() {
  const { data: packages, isLoading, isError, create, update, remove } = useAdminPricing();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  function startCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function startEdit(pkg: PricingPackage) {
    setEditingId(pkg.id);
    setForm({
      name: pkg.name,
      originalPrice: String(pkg.original_price_cents / 100),
      discountedPrice: pkg.discounted_price_cents ? String(pkg.discounted_price_cents / 100) : '',
      currency: pkg.currency,
      badgeText: pkg.badge_text ?? '',
      isActive: pkg.is_active,
      sortOrder: String(pkg.sort_order),
    });
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const input: PricingPackageInput = {
      name: form.name,
      originalPriceCents: Math.round(Number(form.originalPrice) * 100),
      discountedPriceCents: form.discountedPrice
        ? Math.round(Number(form.discountedPrice) * 100)
        : null,
      currency: form.currency,
      badgeText: form.badgeText || null,
      isActive: form.isActive,
      sortOrder: Number(form.sortOrder) || 0,
    };
    if (editingId) await update.mutateAsync({ id: editingId, ...input });
    else await create.mutateAsync(input);
    setShowForm(false);
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete this pricing package?')) return;
    await remove.mutateAsync(id);
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Pricing Packages</h1>
        {!showForm && (
          <button type="button" onClick={startCreate} className={primaryBtnClass}>
            Add package
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-4 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-5"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass}>Name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Currency</label>
              <input
                required
                maxLength={3}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Original price</label>
              <input
                required
                type="number"
                min={0}
                step="0.01"
                value={form.originalPrice}
                onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Discounted price (optional)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.discountedPrice}
                onChange={(e) => setForm({ ...form, discountedPrice: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Badge text (optional)</label>
              <input
                placeholder="Limited Time Offer"
                value={form.badgeText}
                onChange={(e) => setForm({ ...form, badgeText: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
            <div>
              <label className={labelClass}>Sort order</label>
              <input
                type="number"
                value={form.sortOrder}
                onChange={(e) => setForm({ ...form, sortOrder: e.target.value })}
                className={`mt-1 ${inputClass}`}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.isActive}
              onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
            />
            Active (visible on pricing page)
          </label>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={create.isPending || update.isPending}
              className={primaryBtnClass}
            >
              {editingId ? 'Save changes' : 'Create package'}
            </button>
            <button type="button" onClick={() => setShowForm(false)} className={secondaryBtnClass}>
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className={`mt-4 ${tableWrapClass}`}>
        <table className="w-full">
          <thead className="border-b border-slate-200">
            <tr>
              <th className={thClass}>Name</th>
              <th className={thClass}>Price</th>
              <th className={thClass}>Badge</th>
              <th className={thClass}>Active</th>
              <th className={thClass}></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {isLoading && (
              <tr>
                <td className={tdClass} colSpan={5}>
                  Loading…
                </td>
              </tr>
            )}
            {isError && (
              <tr>
                <td className={tdClass} colSpan={5}>
                  Couldn't load pricing packages.
                </td>
              </tr>
            )}
            {packages?.map((pkg) => (
              <tr key={pkg.id}>
                <td className={tdClass}>{pkg.name}</td>
                <td className={tdClass}>
                  {pkg.discounted_price_cents ? (
                    <>
                      <span className="mr-2 text-slate-400 line-through">
                        {formatMoney(pkg.original_price_cents, pkg.currency)}
                      </span>
                      {formatMoney(pkg.discounted_price_cents, pkg.currency)}
                    </>
                  ) : (
                    formatMoney(pkg.original_price_cents, pkg.currency)
                  )}
                </td>
                <td className={tdClass}>
                  {pkg.badge_text && (
                    <span className="inline-block rounded-full bg-accent-100 px-2.5 py-0.5 text-xs font-semibold text-accent-800">
                      {pkg.badge_text}
                    </span>
                  )}
                </td>
                <td className={tdClass}>{pkg.is_active ? 'Yes' : 'No'}</td>
                <td className={`${tdClass} text-right`}>
                  <button type="button" onClick={() => startEdit(pkg)} className={editBtnClass}>
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(pkg.id)}
                    className={`${dangerBtnClass} ml-3`}
                  >
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
