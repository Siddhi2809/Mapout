'use client';

import React, { useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { SearchableSelect } from '@/components/ui/SearchableSelect';
import { PRODUCT_NAV } from '@/lib/nav';
import { useERP } from '@/context/ERPContext';
import { BOM, BOMItem } from '@/types/erp';
import {
  Layers,
  Plus,
  Trash2,
  Edit2,
  CheckCircle2,
  X,
  Search,
  Calculator,
  GitBranch,
  Boxes,
  AlertCircle,
  Eye,
} from 'lucide-react';

export default function BOMPage() {
  const {
    boms,
    products,
    rawMaterials,
    addBOM,
    updateBOM,
    deleteBOM,
    refreshBOMsFromDB,
    createNewBOMVersion,
    refreshProductsFromDB,
    refreshRawMaterialsFromDB,
  } = useERP();

  // Fetch latest BOMs, products, and raw materials from database on load
  React.useEffect(() => {
    refreshBOMsFromDB();
    refreshProductsFromDB();
    refreshRawMaterialsFromDB();
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProductFilter, setSelectedProductFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Modal States
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isViewModalOpen, setIsViewModalOpen] = useState(false);
  const [selectedBOM, setSelectedBOM] = useState<BOM | null>(null);
  const [deletingBOM, setDeletingBOM] = useState<BOM | null>(null);
  const [isDeletingBOM, setIsDeletingBOM] = useState(false);
  const [isSavingBOM, setIsSavingBOM] = useState(false);

  // Form State
  const [formProductId, setFormProductId] = useState('');
  const [formVersion, setFormVersion] = useState<string>('');
  const [formStatus, setFormStatus] = useState<'Draft' | 'Active' | 'Inactive'>('Active');
  const [bomItems, setBomItems] = useState<
    { rawMaterialId: string; rawMaterialName: string; sku: string; unit: string; quantity: string | number; wastagePercent: string | number; notes: string }[]
  >([]);

  // Requirement Calculator State inside Modal
  const [testProductionQty, setTestProductionQty] = useState<string>('');

  const [formError, setFormError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 4000);
  };

  const filteredBOMs = boms.filter((b) => {
    const matchSearch =
      b.bomNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.productName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchProd = selectedProductFilter === 'ALL' || b.productId === selectedProductFilter;
    const matchStatus = statusFilter === 'ALL' || b.status === statusFilter;
    return matchSearch && matchProd && matchStatus;
  });

  const handleOpenCreateModal = () => {
    refreshProductsFromDB();
    refreshRawMaterialsFromDB();
    setFormProductId('');
    setFormVersion('');
    setFormStatus('Active');
    setBomItems([
      {
        rawMaterialId: '',
        rawMaterialName: '',
        sku: '',
        unit: 'PCS',
        quantity: '',
        wastagePercent: '',
        notes: '',
      },
    ]);
    setFormError(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (b: BOM) => {
    refreshProductsFromDB();
    refreshRawMaterialsFromDB();
    setSelectedBOM(b);
    setFormProductId(b.productId);
    setFormVersion(String(b.version));
    setFormStatus(b.status);
    setBomItems(
      b.items.map((i) => ({
        rawMaterialId: i.rawMaterialId,
        rawMaterialName: i.rawMaterialName,
        sku: i.sku,
        unit: i.unit,
        quantity: i.quantity,
        wastagePercent: i.wastagePercent,
        notes: i.notes || '',
      }))
    );
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const handleOpenViewModal = (b: BOM) => {
    setSelectedBOM(b);
    setIsViewModalOpen(true);
  };

  const handleCreateNewVersion = (b: BOM) => {
    const res = createNewBOMVersion(b.productId, b.items);
    if (!res.success) {
      alert(res.message);
    } else {
      showToast(`Created new active BOM version for ${b.productName}.`);
    }
  };

  const handleAddMaterialRow = () => {
    const firstRM = rawMaterials[0];
    setBomItems([
      ...bomItems,
      {
        rawMaterialId: '',
        rawMaterialName: '',
        sku: '',
        unit: 'PCS',
        quantity: '',
        wastagePercent: '',
        notes: '',
      },
    ]);
  };

  const handleRemoveMaterialRow = (index: number) => {
    if (bomItems.length === 1) {
      alert('BOM must contain at least one raw material.');
      return;
    }
    setBomItems(bomItems.filter((_, idx) => idx !== index));
  };

  const handleMaterialSelectChange = (index: number, rmId: string) => {
    const rm = rawMaterials.find((r) => r.id === rmId);
    if (!rm) return;
    const updated = [...bomItems];
    updated[index] = {
      ...updated[index],
      rawMaterialId: rm.id,
      rawMaterialName: rm.name,
      sku: rm.sku,
      unit: rm.unit,
    };
    setBomItems(updated);
  };

  const handleProductSelectChange = (productId: string) => {
    setFormProductId(productId);
    if (!productId || isEditModalOpen) return;

    const prod = products.find((p) => p.id === productId);
    if (!prod) return;

    const savedRMs = Array.isArray(prod.rawMaterialQuantities) ? prod.rawMaterialQuantities : [];
    if (savedRMs.length > 0) {
      const prefilledRows = savedRMs.map((rmq) => {
        const liveRM = rawMaterials.find(
          (rm) =>
            (rmq.rawMaterialId && rm.id === rmq.rawMaterialId) ||
            (rmq.sku && rm.sku === rmq.sku) ||
            (rmq.rawMaterialName &&
              rm.name.toLowerCase() === rmq.rawMaterialName.toLowerCase())
        );
        return {
          rawMaterialId: liveRM ? liveRM.id : rmq.rawMaterialId || '',
          rawMaterialName: liveRM ? liveRM.name : rmq.rawMaterialName || '',
          sku: liveRM ? liveRM.sku : rmq.sku || '',
          unit: liveRM ? liveRM.unit : rmq.unit || 'PCS',
          quantity:
            rmq.quantityUsed !== undefined && rmq.quantityUsed !== null && Number(rmq.quantityUsed) > 0
              ? String(rmq.quantityUsed)
              : '',
          wastagePercent:
            rmq.wastagePercent !== undefined && rmq.wastagePercent !== null && Number(rmq.wastagePercent) > 0
              ? String(rmq.wastagePercent)
              : '',
          notes: rmq.notes || '',
        };
      });
      setBomItems(prefilledRows);
    } else {
      setBomItems([
        {
          rawMaterialId: '',
          rawMaterialName: '',
          sku: '',
          unit: 'PCS',
          quantity: '',
          wastagePercent: '',
          notes: '',
        },
      ]);
    }
  };

  const handleSaveBOM = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formProductId) return setFormError('Please select a product.');
    if (bomItems.length === 0) return setFormError('BOM must contain at least one raw material.');

    const normalizedItems = bomItems.map((item) => ({
      ...item,
      quantity: item.quantity === '' ? 0 : Number(item.quantity),
      wastagePercent: item.wastagePercent === '' ? 0 : Number(item.wastagePercent),
    }));

    for (let i = 0; i < normalizedItems.length; i++) {
      if (normalizedItems[i].quantity <= 0) {
        return setFormError(`Quantity for ${normalizedItems[i].rawMaterialName} must be greater than zero.`);
      }
    }

    const prod = products.find((p) => p.id === formProductId);
    const payload = {
      productId: formProductId,
      productName: prod ? prod.name : 'Unknown Product',
      version: formVersion === '' ? 1 : parseInt(formVersion, 10) || 1,
      status: formStatus,
      items: normalizedItems,
    };

    setIsSavingBOM(true);
    try {
      if (isEditModalOpen && selectedBOM) {
        const res = await fetch('/api/boms', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: selectedBOM.id, ...payload }),
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          setFormError(data?.message || 'Failed to update BOM in database.');
          return;
        }
        await refreshBOMsFromDB();
        await refreshProductsFromDB();
        await refreshRawMaterialsFromDB();
        showToast(`BOM "${selectedBOM.bomNumber}" updated. Product and raw material stock synced.`);
        setIsEditModalOpen(false);
      } else {
        const bomNumber = `BOM-${prod?.sku || prod?.productCode || 'PROD'}-v${payload.version}`;
        const res = await fetch('/api/boms', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            bomNumber,
            createdDate: new Date().toISOString().split('T')[0],
            createdBy: 'Product Manager',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          setFormError(data?.message || 'Failed to create BOM in database.');
          return;
        }
        await refreshBOMsFromDB();
        await refreshProductsFromDB();
        await refreshRawMaterialsFromDB();
        showToast(
          `BOM created! Added ${payload.version} to "${payload.productName}" stock and deducted raw materials.`
        );
        setIsCreateModalOpen(false);
      }
    } catch (err: any) {
      setFormError(err?.message || 'Network error while saving BOM.');
    } finally {
      setIsSavingBOM(false);
    }
  };

  const handleConfirmDeleteBOM = async () => {
    if (!deletingBOM) return;
    setIsDeletingBOM(true);
    try {
      const res = await deleteBOM(deletingBOM.id);
      if (!res.success) {
        alert(res.message || 'Failed to delete BOM from database.');
        return;
      }
      await refreshBOMsFromDB();
      showToast(`BOM "${deletingBOM.bomNumber}" deleted from database.`);
      setDeletingBOM(null);
    } finally {
      setIsDeletingBOM(false);
    }
  };

  return (
    <DashboardLayout
      roleTitle="Product Management"
      roleBadge="Product Manager"
      navItems={PRODUCT_NAV}
    >
      <div className="space-y-6">
        {/* Toast Alert */}
        {toastMessage && (
          <div className="fixed top-20 right-8 z-50 px-4 py-3 rounded-xl bg-emerald-600 text-white font-medium text-xs shadow-xl flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-4 h-4" /> {toastMessage}
          </div>
        )}

        {/* Top Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bill of Materials (BOM)</h1>
            <p className="text-xs text-slate-600 mt-1">
              Define raw material component recipes, wastage percentages, and version history for manufactured products.
            </p>
          </div>
          <button
            onClick={handleOpenCreateModal}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-2 transition shadow-lg shadow-blue-900/10"
          >
            <Plus className="w-4 h-4 text-white" /> Create BOM
          </button>
        </div>

        {/* Filters */}
        <div className="erp-card p-4 bg-white border border-slate-200 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search BOM # or Product Name..."
              className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-3 w-full md:w-auto">
            <select
              value={selectedProductFilter}
              onChange={(e) => setSelectedProductFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white transition"
            >
              <option value="ALL">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:bg-white transition"
            >
              <option value="ALL">All Status</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
        </div>

        {/* BOM List Table */}
        <div className="erp-card overflow-hidden bg-white border border-slate-200 shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-800">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 uppercase tracking-wider font-bold">
                  <th className="p-3.5">BOM Number</th>
                  <th className="p-3.5">Product Name</th>
                  <th className="p-3.5 text-center">Version</th>
                  <th className="p-3.5 text-center">Product Qty</th>
                  <th className="p-3.5 text-center">Materials</th>
                  <th className="p-3.5">Created Date</th>
                  <th className="p-3.5 text-center">Status</th>
                  <th className="p-3.5 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredBOMs.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition">
                    <td className="p-3.5 font-mono text-blue-700 font-bold">{b.bomNumber}</td>
                    <td className="p-3.5 font-bold text-slate-900 max-w-[250px]">{b.productName}</td>
                    <td className="p-3.5 text-center font-bold text-slate-800">
                      <span className="px-2 py-0.5 rounded-lg bg-slate-100 border border-slate-200">
                        v{b.version}
                      </span>
                    </td>
                    <td className="p-3.5 text-center font-bold text-blue-700">
                      {b.version}
                    </td>
                    <td className="p-3.5 text-center font-bold text-emerald-700">
                      {b.items.length} Items
                    </td>
                    <td className="p-3.5 text-slate-600 font-mono">{b.createdDate}</td>
                    <td className="p-3.5 text-center">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          b.status === 'Active'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : b.status === 'Draft'
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200'
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => handleOpenViewModal(b)}
                          title="View BOM Details & Requirement Calculator"
                          className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-blue-700 hover:bg-slate-200 transition"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleOpenEditModal(b)}
                          title="Edit BOM"
                          className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-emerald-700 hover:bg-slate-200 transition"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleCreateNewVersion(b)}
                          title="Create New BOM Version (v+1)"
                          className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-blue-700 hover:bg-slate-200 transition"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingBOM(b)}
                          title="Delete BOM"
                          className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-100 transition"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}

                {filteredBOMs.length === 0 && (
                  <tr>
                    <td colSpan={8} className="p-12 text-center text-slate-500 text-xs">
                      No BOM records found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CREATE / EDIT BOM MODAL */}
        {(isCreateModalOpen || isEditModalOpen) && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsCreateModalOpen(false);
                setIsEditModalOpen(false);
              }
            }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl p-6 space-y-6 shadow-2xl my-8 text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="w-5 h-5 text-blue-600" />
                  {isEditModalOpen ? 'Edit Bill of Materials' : 'Create New Bill of Materials (BOM)'}
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreateModalOpen(false);
                    setIsEditModalOpen(false);
                  }}
                  title="Close / Minimize Form"
                  aria-label="Close / Minimize Form"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 transition flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {formError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" /> {formError}
                </div>
              )}

              <form onSubmit={handleSaveBOM} className="space-y-6">
                {/* Header Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
                  <div>
                    <label className="block text-slate-700 text-[11px] mb-1 font-semibold">Select Product *</label>
                    <SearchableSelect
                      disabled={isEditModalOpen}
                      value={formProductId}
                      onChange={(id) => handleProductSelectChange(id)}
                      placeholder="Search product by name or SKU..."
                      options={products.map((p) => ({
                        id: p.id,
                        label: p.name,
                        sublabel: [
                          p.sku || '',
                          `Stock: ${p.currentStock ?? 0}`,
                          Array.isArray(p.rawMaterialQuantities) && p.rawMaterialQuantities.length > 0
                            ? `${p.rawMaterialQuantities.length} RM`
                            : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || undefined,
                      }))}
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 text-[11px] mb-1 font-semibold">BOM Version / Product Qty</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formVersion}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || /^\d*$/.test(val)) {
                          setFormVersion(val);
                        }
                      }}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:outline-none focus:border-blue-500 transition"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-700 text-[11px] mb-1 font-semibold">BOM Status</label>
                    <select
                      value={formStatus}
                      onChange={(e) => setFormStatus(e.target.value as any)}
                      className="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500 transition"
                    >
                      <option value="Active">Active (Default for Production)</option>
                      <option value="Draft">Draft</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </div>

                {/* Raw Material Items List */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-700 uppercase tracking-wide">
                      Raw Material Components Required (Deducted Directly)
                    </h4>
                    <button
                      type="button"
                      onClick={handleAddMaterialRow}
                      className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 hover:bg-emerald-100 text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Material Row
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {bomItems.map((item, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                      >
                        <div className="sm:col-span-5">
                          <label className="block text-slate-600 text-[10px] mb-1 font-semibold">Raw Material</label>
                          <SearchableSelect
                            value={item.rawMaterialId}
                            onChange={(id) => handleMaterialSelectChange(idx, id)}
                            placeholder="Search raw material by name or SKU..."
                            options={rawMaterials
                              .filter((rm) => (rm.status || 'ACTIVE') === 'ACTIVE' || rm.id === item.rawMaterialId)
                              .map((rm) => ({
                                id: rm.id,
                                label: rm.name,
                                sublabel: `${rm.sku || ''} · ${rm.category || 'Component'} · ₹${rm.unitCost}`,
                                badge: `${rm.currentStock} ${rm.unit}`,
                              }))}
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-slate-600 text-[10px] mb-1 font-semibold">Qty</label>
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              inputMode="numeric"
                              value={item.quantity}
                              onChange={(e) => {
                                const raw = e.target.value;
                                if (raw === '' || /^\d*$/.test(raw)) {
                                  const updated = [...bomItems];
                                  updated[idx].quantity = raw;
                                  setBomItems(updated);
                                }
                              }}
                              className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
                            />
                            <span className="text-[10px] text-slate-600 font-mono font-bold shrink-0">{item.unit}</span>
                          </div>
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-slate-600 text-[10px] mb-1 font-semibold">Wastage %</label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={item.wastagePercent}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (raw === '' || /^\d*$/.test(raw)) {
                                const updated = [...bomItems];
                                updated[idx].wastagePercent = raw;
                                setBomItems(updated);
                              }
                            }}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900 focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-slate-600 text-[10px] mb-1 font-semibold">Notes</label>
                          <input
                            type="text"
                            placeholder="e.g. Pin 4 wire"
                            value={item.notes}
                            onChange={(e) => {
                              const updated = [...bomItems];
                              updated[idx].notes = e.target.value;
                              setBomItems(updated);
                            }}
                            className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-1 text-right pt-4 sm:pt-0">
                          <button
                            type="button"
                            onClick={() => handleRemoveMaterialRow(idx)}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 hover:bg-rose-100"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Submit Actions */}
                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={() => {
                      setIsCreateModalOpen(false);
                      setIsEditModalOpen(false);
                    }}
                    className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingBOM}
                    className="px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-500 shadow-lg shadow-blue-900/10 disabled:opacity-50"
                  >
                    {isSavingBOM
                      ? 'Saving...'
                      : isEditModalOpen
                      ? 'Save BOM Changes'
                      : 'Save & Activate BOM'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* VIEW BOM DETAILS & CALCULATOR MODAL */}
        {isViewModalOpen && selectedBOM && (
          <div
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsViewModalOpen(false);
              }
            }}
            className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl p-6 space-y-6 shadow-2xl text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">{selectedBOM.bomNumber}</h3>
                  <div className="text-xs text-slate-600">
                    Product: <span className="text-blue-700 font-bold">{selectedBOM.productName}</span> | Version: v{selectedBOM.version}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsViewModalOpen(false)}
                  title="Close / Minimize Modal"
                  aria-label="Close / Minimize Modal"
                  className="p-1.5 rounded-xl text-slate-400 hover:text-slate-700 transition flex items-center justify-center"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Components List */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wide">BOM Component Breakdown</h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left text-xs text-slate-800">
                    <thead className="bg-slate-50 border-b border-slate-200 text-slate-700 font-bold">
                      <tr>
                        <th className="py-2 px-3">Raw Material</th>
                        <th className="py-2 px-3 text-right">Quantity Required</th>
                        <th className="py-2 px-3 text-right">Wastage %</th>
                        <th className="py-2 px-3">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedBOM.items.map((i, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-bold text-slate-900">{i.rawMaterialName}</td>
                          <td className="py-2 px-3 text-right font-bold text-slate-900">
                            {i.quantity} {i.unit}
                          </td>
                          <td className="py-2 px-3 text-right text-slate-600">{i.wastagePercent}%</td>
                          <td className="py-2 px-3 text-slate-500">{i.notes || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interactive Calculator */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-blue-700 flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-blue-600" /> Production Material Calculator
                  </h4>
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-600 font-semibold">Planned Build Units:</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={testProductionQty}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (val === '' || /^\d*$/.test(val)) {
                          setTestProductionQty(val);
                        }
                      }}
                      className="w-20 bg-white border border-slate-300 rounded-lg px-2 py-1 text-xs text-slate-900 font-bold focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1.5 pt-2">
                  {selectedBOM.items.map((item, idx) => {
                    const calcQty = testProductionQty === '' ? 0 : parseInt(testProductionQty, 10) || 0;
                    const req = Math.ceil(
                      item.quantity * calcQty * (1 + (item.wastagePercent || 0) / 100)
                    );
                    const rm = rawMaterials.find((r) => r.id === item.rawMaterialId);
                    const avail = rm ? rm.currentStock : 0;
                    const shortage = Math.max(0, req - avail);
                    return (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-white border border-slate-200 flex items-center justify-between text-xs"
                      >
                        <span className="text-slate-800 font-bold">{item.rawMaterialName}</span>
                        <div className="flex items-center gap-4 text-right">
                          <div>
                            <span className="text-slate-500 font-medium">Required:</span>{' '}
                            <span className="font-bold text-slate-900">
                              {req} {item.unit}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500 font-medium">Available:</span>{' '}
                            <span className={shortage > 0 ? 'font-bold text-rose-700' : 'font-bold text-emerald-700'}>
                              {avail} {item.unit}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-200">
                <button
                  onClick={() => setIsViewModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
        {/* DELETE BOM CONFIRMATION MODAL */}
        {deletingBOM && (
          <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl text-slate-900">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Trash2 className="w-5 h-5 text-rose-600" />
                  Delete BOM
                </h3>
                <button
                  type="button"
                  onClick={() => setDeletingBOM(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-slate-600">
                Are you sure you want to permanently delete{' '}
                <span className="font-bold text-slate-900">{deletingBOM.bomNumber}</span> ({deletingBOM.productName}) from the database?
              </p>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeletingBOM(null)}
                  disabled={isDeletingBOM}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDeleteBOM}
                  disabled={isDeletingBOM}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                >
                  {isDeletingBOM ? 'Deleting...' : 'Delete BOM'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
