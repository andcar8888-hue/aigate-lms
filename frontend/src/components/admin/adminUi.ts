// Shared Tailwind class strings for the admin CRUD screens — kept as plain
// strings rather than wrapper components so each page can still compose them
// with per-field layout without fighting a generic abstraction.
export const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500';
export const labelClass = 'text-sm font-medium text-slate-700';
export const primaryBtnClass =
  'rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60';
export const secondaryBtnClass =
  'rounded-md border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50';
export const dangerBtnClass = 'text-sm font-medium text-red-600 hover:text-red-700';
export const editBtnClass = 'text-sm font-medium text-brand-600 hover:text-brand-700';
export const cardClass = 'rounded-xl border border-slate-200 bg-white p-6 shadow-sm';
export const tableWrapClass = 'overflow-x-auto rounded-xl border border-slate-200 bg-white';
export const thClass =
  'px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500';
export const tdClass = 'px-4 py-3 text-sm text-slate-700';
