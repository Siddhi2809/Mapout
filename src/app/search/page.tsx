'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Search,
  ArrowRight,
  SlidersHorizontal,
  X,
  Package,
  FileText,
  Sparkles,
  Hash,
  Filter,
} from 'lucide-react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { ADMIN_NAV, PRODUCT_NAV, RAW_MATERIAL_NAV, SALES_NAV } from '@/lib/nav';
import { useERP } from '@/context/ERPContext';
import type { Quotation } from '@/types/erp';
import {
  executeGlobalSearch,
  parseGlobalSearchQuery,
  SEARCH_CATEGORY_META,
  SEARCH_CATEGORY_ORDER,
  type SearchCategory,
  type SearchResultItem,
} from '@/lib/globalSearch';

const EXAMPLE_QUERIES = [
  '5 quantity',
  '5 qty quotation',
  '5 qty invoice',
  '5 qty order',
  '5 qty product',
  '5 qty raw material',
  '5 qty po',
  '5 qty bom',
];

function SearchResultsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') || '';

  const {
    quotations,
    invoices,
    salesOrders,
    products,
    rawMaterials,
    purchaseOrders,
    boms,
    dispatches,
    productReturns,
    materialReceipts,
    materialConsumptions,
    customers,
    leads,
    suppliers,
    activeRole,
  } = useERP();

  const [inputValue, setInputValue] = useState(urlQuery);
  const [selectedTab, setSelectedTab] = useState<SearchCategory | 'ALL'>('ALL');
  const [allQuotations, setAllQuotations] = useState<Quotation[] | null>(null);
  const [isLoadingAllQuotes, setIsLoadingAllQuotes] = useState(false);

  // Sync input box whenever URL ?q= changes (e.g., from top navbar search)
  useEffect(() => {
    setInputValue(urlQuery);
    setSelectedTab('ALL');
  }, [urlQuery]);

  // One-time fetch of ALL quotations (not just the latest 20 paginated batch) so qty searches are complete
  useEffect(() => {
    let cancelled = false;
    setIsLoadingAllQuotes(true);
    fetch('/api/quotations?limit=all', { cache: 'no-store' })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.success && Array.isArray(json.data)) {
          setAllQuotations(json.data);
        }
      })
      .catch(() => null)
      .finally(() => {
        if (!cancelled) setIsLoadingAllQuotes(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Pick sidebar nav based on logged-in role
  const [roleInfo, setRoleInfo] = useState<{ title: string; badge: string; nav: typeof SALES_NAV }>({
    title: 'Sales Management',
    badge: 'Sales Manager',
    nav: SALES_NAV,
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem('crm_user');
      const role = raw ? JSON.parse(raw)?.role : activeRole;
      if (role === 'ADMIN') {
        setRoleInfo({ title: 'Admin Executive', badge: 'Admin', nav: ADMIN_NAV });
      } else if (role === 'PRODUCT' || role === 'PRODUCTION') {
        setRoleInfo({ title: 'Product Management', badge: 'Production', nav: PRODUCT_NAV });
      } else if (role === 'RAW_MATERIAL' || role === 'STORE') {
        setRoleInfo({ title: 'Raw Material Store', badge: 'Raw Material', nav: RAW_MATERIAL_NAV });
      } else {
        setRoleInfo({ title: 'Sales Management', badge: 'Sales Manager', nav: SALES_NAV });
      }
    } catch {
      // Keep default nav
    }
  }, [activeRole]);

  const effectiveQuotations = useMemo(() => {
    if (allQuotations && allQuotations.length >= quotations.length) return allQuotations;
    // Merge both so freshly created quotations in ERPContext also appear
    const map = new Map<string, Quotation>();
    (allQuotations || []).forEach((q) => map.set(q.id, q));
    quotations.forEach((q) => map.set(q.id, q));
    return Array.from(map.values());
  }, [allQuotations, quotations]);

  const parsed = useMemo(() => parseGlobalSearchQuery(urlQuery), [urlQuery]);

  const allResults = useMemo(() => {
    return executeGlobalSearch(
      {
        quotations: effectiveQuotations,
        invoices,
        salesOrders,
        products,
        rawMaterials,
        purchaseOrders,
        boms,
        dispatches,
        productReturns,
        materialReceipts,
        materialConsumptions,
        customers,
        leads,
        suppliers,
      },
      parsed
    );
  }, [
    effectiveQuotations,
    invoices,
    salesOrders,
    products,
    rawMaterials,
    purchaseOrders,
    boms,
    dispatches,
    productReturns,
    materialReceipts,
    materialConsumptions,
    customers,
    leads,
    suppliers,
    parsed,
  ]);

  // Category counts for tab chips
  const categoryCounts = useMemo(() => {
    const counts = new Map<SearchCategory, number>();
    allResults.forEach((item) => {
      counts.set(item.category, (counts.get(item.category) || 0) + 1);
    });
    return counts;
  }, [allResults]);

  const visibleResults = useMemo(() => {
    if (selectedTab === 'ALL') return allResults;
    return allResults.filter((r) => r.category === selectedTab);
  }, [allResults, selectedTab]);

  // Group results by category in display order
  const groupedResults = useMemo(() => {
    const map = new Map<SearchCategory, SearchResultItem[]>();
    visibleResults.forEach((item) => {
      const list = map.get(item.category) || [];
      list.push(item);
      map.set(item.category, list);
    });
    return SEARCH_CATEGORY_ORDER.filter((cat) => map.has(cat)).map((cat) => ({
      category: cat,
      items: map.get(cat)!,
    }));
  }, [visibleResults]);

  const handleSearchSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = inputValue.trim();
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search');
  };

  const handleExampleClick = (example: string) => {
    setInputValue(example);
    setSelectedTab('ALL');
    router.push(`/search?q=${encodeURIComponent(example)}`);
  };

  return (
    <DashboardLayout roleTitle={roleInfo.title} roleBadge={roleInfo.badge} navItems={roleInfo.nav}>
      <div className="space-y-6">
        {/* Header & Main Search Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h1 className="text-xl font-black text-slate-900 flex items-center gap-2">
                <Search className="w-5 h-5 text-blue-600" />
                Global Search
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Search by quantity across all modules (e.g. <span className="font-semibold text-slate-700">5 quantity</span>) or filter a specific module (e.g. <span className="font-semibold text-slate-700">5 qty quotation</span>).
              </p>
            </div>
            {isLoadingAllQuotes && (
              <span className="text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-full self-start">
                Loading full quotation history...
              </span>
            )}
          </div>

          <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Try: 5 quantity, 5 qty quotation, 5 qty invoice, INV-101, customer name..."
                className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-600 focus:bg-white transition"
                autoFocus
              />
              {inputValue && (
                <button
                  type="button"
                  onClick={() => {
                    setInputValue('');
                    router.push('/search');
                  }}
                  className="absolute right-3 top-2.5 p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-200 transition"
                  title="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-sm transition flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <Search className="w-4 h-4" />
              Search
            </button>
          </form>

          {/* Quick Example Pills */}
          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mr-1">
              <Sparkles className="w-3 h-3" /> Try:
            </span>
            {EXAMPLE_QUERIES.map((example) => {
              const isActive = urlQuery.trim().toLowerCase() === example.toLowerCase();
              return (
                <button
                  key={example}
                  type="button"
                  onClick={() => handleExampleClick(example)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition cursor-pointer ${
                    isActive
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-blue-300 hover:text-blue-700 hover:bg-blue-50'
                  }`}
                >
                  {example}
                </button>
              );
            })}
          </div>

          {/* Active Parsed Filter Summary */}
          {urlQuery.trim() && (
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                <SlidersHorizontal className="w-3.5 h-3.5" /> Detected Filters:
              </span>
              {parsed.quantity !== null && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                  <Hash className="w-3 h-3" /> Quantity: {parsed.quantity}
                </span>
              )}
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                <Filter className="w-3 h-3" />{' '}
                {parsed.categoryFilter === 'ALL'
                  ? 'All Modules'
                  : `${SEARCH_CATEGORY_META[parsed.categoryFilter].plural} Only`}
              </span>
              {parsed.textTerms.length > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300">
                  Keywords: {parsed.textTerms.join(' ')}
                </span>
              )}
              <span className="ml-auto text-xs text-slate-600 font-semibold">
                <strong className="text-slate-900">{allResults.length}</strong> matching{' '}
                {allResults.length === 1 ? 'record' : 'records'}
              </span>
            </div>
          )}
        </div>

        {/* Category Filter Tabs */}
        {urlQuery.trim() && allResults.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTab('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                selectedTab === 'ALL'
                  ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              All ({allResults.length})
            </button>
            {SEARCH_CATEGORY_ORDER.filter((cat) => (categoryCounts.get(cat) || 0) > 0).map((cat) => {
              const meta = SEARCH_CATEGORY_META[cat];
              const count = categoryCounts.get(cat) || 0;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedTab(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    selectedTab === cat
                      ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  {meta.plural} ({count})
                </button>
              );
            })}
          </div>
        )}

        {/* Empty Initial State */}
        {!urlQuery.trim() && (
          <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3">
              <Search className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">Search across your entire ERP</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
              Type something like <strong className="text-slate-700">&ldquo;5 quantity&rdquo;</strong> to see every quotation, invoice, order, product, raw material, PO, and BOM with quantity 5 — or <strong className="text-slate-700">&ldquo;5 qty quotation&rdquo;</strong> to view only quotations.
            </p>
          </div>
        )}

        {/* No Results State */}
        {urlQuery.trim() && allResults.length === 0 && !isLoadingAllQuotes && (
          <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              No matching records found for &ldquo;{urlQuery}&rdquo;
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Try a different quantity, remove the module filter, or search by customer name / ref number.
            </p>
          </div>
        )}

        {/* Grouped Search Results */}
        {groupedResults.map(({ category, items }) => {
          const meta = SEARCH_CATEGORY_META[category];
          return (
            <section
              key={category}
              className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                    {meta.plural}
                  </span>
                  <span className="text-xs font-semibold text-slate-600">
                    {items.length} {items.length === 1 ? 'result' : 'results'}
                  </span>
                </div>
                <Link
                  href={meta.href}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1"
                >
                  Open {meta.plural} <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 text-[10.5px] uppercase tracking-wider text-slate-500 font-bold bg-white">
                      <th className="py-2.5 px-4 w-[13%]">Ref #</th>
                      <th className="py-2.5 px-4 w-[24%]">Details</th>
                      <th className="py-2.5 px-4 w-[31%]">Items &amp; Quantity</th>
                      <th className="py-2.5 px-4 text-right w-[10%]">Total</th>
                      <th className="py-2.5 px-4 w-[10%]">Date</th>
                      <th className="py-2.5 px-4 text-center w-[12%]">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {items.map((item) => (
                      <tr key={`${item.category}-${item.id}`} className="hover:bg-blue-50/40 transition">
                        <td className="py-3 px-4 align-top font-mono font-extrabold text-blue-700 whitespace-nowrap">
                          {item.refNumber}
                        </td>
                        <td className="py-3 px-4 align-top">
                          <div className="font-bold text-slate-900">{item.title}</div>
                          {item.subtitle && (
                            <div className="text-[11px] text-slate-500 mt-0.5">{item.subtitle}</div>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top">
                          {item.matchedItems.length > 0 ? (
                            <div className="flex flex-wrap gap-1.5">
                              {item.matchedItems.slice(0, 6).map((mi, idx) => (
                                <span
                                  key={idx}
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] border ${
                                    mi.isMatch
                                      ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 font-medium'
                                  }`}
                                >
                                  <Package className="w-3 h-3 shrink-0 opacity-70" />
                                  <span className="truncate max-w-[180px]">{mi.name}</span>
                                  <span
                                    className={`font-mono px-1 rounded text-[10px] ${
                                      mi.isMatch ? 'bg-amber-200 text-amber-950' : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    Qty: {mi.qty} {mi.unit || ''}
                                  </span>
                                </span>
                              ))}
                              {item.matchedItems.length > 6 && (
                                <span className="text-[10.5px] text-slate-400 self-center font-medium">
                                  +{item.matchedItems.length - 6} more
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-slate-400 text-[11px]">—</span>
                          )}
                        </td>
                        <td className="py-3 px-4 align-top text-right font-mono font-bold text-slate-900 whitespace-nowrap">
                          {item.amount !== undefined && item.amount > 0
                            ? `₹${item.amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`
                            : '—'}
                        </td>
                        <td className="py-3 px-4 align-top text-slate-600 whitespace-nowrap">
                          {item.date ? item.date.split('T')[0] : '—'}
                        </td>
                        <td className="py-3 px-4 align-top text-center">
                          <div className="flex flex-col items-center gap-1.5">
                            {item.status && (
                              <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200 max-w-full truncate">
                                {item.status}
                              </span>
                            )}
                            <Link
                              href={item.href}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 whitespace-nowrap"
                            >
                              View <ArrowRight className="w-3 h-3" />
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </DashboardLayout>
  );
}

export default function GlobalSearchPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-50 flex items-center justify-center text-sm text-slate-500">
          Loading search results...
        </div>
      }
    >
      <SearchResultsContent />
    </Suspense>
  );
}
