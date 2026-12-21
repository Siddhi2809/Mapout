'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { DashboardLayout } from '@/components/DashboardLayout';
import { PRODUCT_NAV } from '@/lib/nav';
import { useERP } from '@/context/ERPContext';
import { ProductSearchInput } from '@/components/product/ProductSearchInput';
import {
  ClipboardList,
  Plus,
  Search,
  UserCheck,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  X,
  ShieldCheck,
  Edit2,
  Trash2,
} from 'lucide-react';

interface TeamTask {
  id: string;
  task: string;
  assignedTeam: string;
  assignedUser: string;
  priority: string;
  dueDate: string;
  status: string;
  notes?: string;
  createdBy?: string;
  updatedAt?: string;
}

const PRODUCTION_STAFF = [
  'Production Staff 1',
  'Production Staff 2',
  'Production Staff 3',
  'Production Staff 4',
];

function parseTaskMeta(notes?: string) {
  if (!notes) return null;
  const match = notes.match(/\[PROD:([^|\]]+)\|QTY:(\d+)\|TESTED:(true|false)\]/);
  if (!match) return null;
  return {
    productId: match[1],
    quantity: Number(match[2]),
    tested: match[3] === 'true',
  };
}

export default function ProductTeamTasksPage() {
  const { products, boms, rawMaterials, refreshProductsFromDB, refreshRawMaterialsFromDB } = useERP();
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TeamTask | null>(null);
  const [deletingTask, setDeletingTask] = useState<TeamTask | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [taskTitle, setTaskTitle] = useState('');
  const [selectedProductId, setSelectedProductId] = useState('');
  const [targetQty, setTargetQty] = useState<string>('');
  const [assignedUser, setAssignedUser] = useState(PRODUCTION_STAFF[0]);
  const [priority, setPriority] = useState<'Low' | 'Medium' | 'High' | 'Urgent'>('Medium');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/tasks');
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setTasks(
          data.data.filter(
            (t: TeamTask) =>
              t.assignedTeam === 'Product Team' ||
              PRODUCTION_STAFF.includes(t.assignedUser)
          )
        );
      }
    } catch (err) {
      console.error('Failed to fetch team tasks:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, []);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tasks;
    return tasks.filter(
      (t) =>
        t.task?.toLowerCase().includes(q) ||
        t.assignedUser?.toLowerCase().includes(q) ||
        t.notes?.toLowerCase().includes(q)
    );
  }, [tasks, searchQuery]);

  const openCreateModal = () => {
    setEditingTask(null);
    setTaskTitle('');
    setSelectedProductId('');
    setTargetQty('');
    setAssignedUser(PRODUCTION_STAFF[0]);
    setPriority('Medium');
    setDueDate(new Date().toISOString().split('T')[0]);
    setNotes('');
    setIsModalOpen(true);
  };

  const openEditModal = (t: TeamTask) => {
    const meta = parseTaskMeta(t.notes);
    const cleanNotes = (t.notes || '').replace(/\[PROD:[^\]]+\]\s*/g, '').trim();
    setEditingTask(t);
    setTaskTitle(t.task || '');
    setSelectedProductId(meta?.productId || '');
    setTargetQty(meta?.quantity ? String(meta.quantity) : '');
    setAssignedUser(t.assignedUser || PRODUCTION_STAFF[0]);
    setPriority((t.priority as 'Low' | 'Medium' | 'High' | 'Urgent') || 'Medium');
    setDueDate(t.dueDate || new Date().toISOString().split('T')[0]);
    setNotes(cleanNotes);
    setIsModalOpen(true);
  };

  const handleAssignTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Number(targetQty) || 0;
    const prod = products.find((p) => p.id === selectedProductId);
    const finalTitle =
      taskTitle.trim() ||
      (prod && qtyNum > 0 ? `Produce ${qtyNum} × ${prod.name}` : '');
    if (!finalTitle) return;

    const existingMeta = editingTask ? parseTaskMeta(editingTask.notes) : null;
    const testedFlag = existingMeta?.tested ? 'true' : 'false';
    const metaTag =
      prod && qtyNum > 0 ? `[PROD:${prod.id}|QTY:${qtyNum}|TESTED:${testedFlag}]` : '';
    const finalNotes = [metaTag, notes.trim()].filter(Boolean).join(' ');

    setSubmitting(true);
    setFeedback(null);
    try {
      const isEditing = Boolean(editingTask);
      const res = await fetch('/api/tasks', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          isEditing
            ? {
                id: editingTask!.id,
                task: finalTitle,
                assignedTeam: 'Product Team',
                assignedUser,
                priority,
                dueDate,
                notes: finalNotes,
              }
            : {
                task: finalTitle,
                assignedTeam: 'Product Team',
                assignedUser,
                priority,
                dueDate,
                status: 'Pending',
                notes: finalNotes,
                createdBy: 'Product Manager',
              }
        ),
      });
      const data = await res.json();
      if (data.success) {
        setIsModalOpen(false);
        setEditingTask(null);
        setTaskTitle('');
        setSelectedProductId('');
        setTargetQty('');
        setNotes('');
        setFeedback({
          type: 'success',
          msg: isEditing ? 'Task updated in database.' : `Task assigned to ${assignedUser}.`,
        });
        await fetchTasks();
      } else {
        setFeedback({
          type: 'error',
          msg: data.message || (isEditing ? 'Failed to update task.' : 'Failed to assign task.'),
        });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.message || 'Network error.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDeleteTask = async () => {
    if (!deletingTask) return;
    setIsDeleting(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/tasks?id=${encodeURIComponent(deletingTask.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setDeletingTask(null);
        setFeedback({ type: 'success', msg: 'Task deleted from database.' });
        await fetchTasks();
      } else {
        setFeedback({ type: 'error', msg: data?.message || 'Failed to delete task.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.message || 'Network error.' });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks((prev) =>
          prev.map((t) =>
            t.id === id ? { ...t, status: newStatus, updatedAt: new Date().toISOString() } : t
          )
        );
      }
    } catch (err) {
      console.error('Failed to update task status:', err);
    }
  };

  const handleSaveReply = async (t: TeamTask) => {
    if (!replyText.trim()) return;
    const metaMatch = (t.notes || '').match(/\[PROD:[^\]]+\]/);
    const metaPrefix = metaMatch ? metaMatch[0] + ' ' : '';
    const existingClean = (t.notes || '').replace(/\[PROD:[^\]]+\]\s*/g, '').trim();
    const stamp = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
    const updatedClean = existingClean
      ? `${existingClean} | PM (${stamp}): ${replyText.trim()}`
      : `PM (${stamp}): ${replyText.trim()}`;
    const finalNotes = `${metaPrefix}${updatedClean}`.trim();

    try {
      const res = await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, notes: finalNotes }),
      });
      const data = await res.json();
      if (data.success) {
        setTasks((prev) => prev.map((x) => (x.id === t.id ? { ...x, notes: finalNotes } : x)));
        setReplyingId(null);
        setReplyText('');
      }
    } catch (err) {
      console.error('Failed to save reply:', err);
    }
  };

  const handleTestAndApprove = async (t: TeamTask) => {
    const meta = parseTaskMeta(t.notes);
    if (!meta || meta.tested) return;
    setApprovingId(t.id);
    setFeedback(null);
    try {
      const addRes = await fetch('/api/products', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          additions: [{ productId: meta.productId, quantity: meta.quantity }],
        }),
      });
      const addData = await addRes.json();
      if (!addData.success) {
        setFeedback({ type: 'error', msg: addData.message || 'Failed to add stock.' });
        return;
      }

      // Deduct required raw materials for the produced quantity (from active BOM or product rawMaterialQuantities)
      const activeBom =
        boms.find((b) => b.productId === meta.productId && b.status === 'Active') ||
        boms.find((b) => b.productId === meta.productId);
      const prod = products.find((p) => p.id === meta.productId);
      const rmList =
        activeBom?.items?.map((i) => ({
          rawMaterialId: i.rawMaterialId,
          qtyPerUnit: Number(i.quantity) || 0,
        })) ||
        prod?.rawMaterialQuantities?.map((i) => ({
          rawMaterialId: i.rawMaterialId,
          qtyPerUnit: Number(i.quantityUsed) || 0,
        })) ||
        [];

      for (const reqItem of rmList) {
        const totalToDeduct = reqItem.qtyPerUnit * meta.quantity;
        if (totalToDeduct <= 0) continue;
        const rm = rawMaterials.find((r) => r.id === reqItem.rawMaterialId);
        if (!rm) continue;
        const nextStock = Math.max(0, (rm.currentStock || 0) - totalToDeduct);
        await fetch('/api/raw-materials', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: rm.id, currentStock: nextStock }),
        });
      }

      const updatedNotes = (t.notes || '').replace('|TESTED:false]', '|TESTED:true]');
      await fetch('/api/tasks', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: t.id, notes: updatedNotes }),
      });

      await refreshProductsFromDB?.();
      await refreshRawMaterialsFromDB?.();
      await fetchTasks();
      setFeedback({
        type: 'success',
        msg: `Tested & Approved! Added ${meta.quantity} units to stock and deducted required raw materials.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', msg: err.message || 'Approval failed.' });
    } finally {
      setApprovingId(null);
    }
  };

  return (
    <DashboardLayout navItems={PRODUCT_NAV} roleTitle="Product Management" roleBadge="Product Manager">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ClipboardList className="w-6 h-6 text-blue-600" />
              Production Team Tasks
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Assign daily production tasks to Production Staff 1 &amp; 2, then test &amp; approve to add stock.
            </p>
          </div>
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Assign Task to Staff
          </button>
        </div>

        {feedback && (
          <div
            className={`flex items-center gap-2 p-3 rounded-lg text-sm border ${
              feedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-700'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback.msg}</span>
          </div>
        )}

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search task or staff member..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600 uppercase">
                  <th className="px-4 py-3">Task</th>
                  <th className="px-4 py-3">Assigned To</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Status &amp; Approval</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      Loading team tasks...
                    </td>
                  </tr>
                ) : filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-500">
                      No tasks assigned yet. Click &quot;Assign Task to Staff&quot; to send work.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => {
                    const meta = parseTaskMeta(t.notes);
                    const cleanNotes = (t.notes || '')
                      .replace(/\[PROD:[^\]]+\]\s*/g, '')
                      .trim();
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3">
                          <div className="font-medium text-slate-900">{t.task}</div>
                          {cleanNotes && (
                            <div className="text-xs font-medium text-slate-900 bg-slate-100 px-2.5 py-1.5 rounded-lg border border-slate-200 mt-1.5">
                              {cleanNotes}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-800">
                            <UserCheck className="w-3.5 h-3.5 text-blue-600" />
                            {t.assignedUser}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium">{t.priority}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5 text-slate-400" />
                            {t.dueDate}
                          </span>
                        </td>
                        <td className="px-4 py-3 space-y-1.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              value={t.status}
                              onChange={(e) => handleStatusChange(t.id, e.target.value)}
                              className="px-2 py-1 text-xs font-semibold border border-slate-200 rounded-lg bg-white"
                            >
                              <option value="Pending">Pending</option>
                              <option value="In Progress">In Progress</option>
                              <option value="Completed">Completed</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingId(replyingId === t.id ? null : t.id);
                                setReplyText('');
                              }}
                              className="px-2 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100"
                            >
                              Reply
                            </button>
                            {t.status === 'Completed' && meta && !meta.tested && (
                              <button
                                type="button"
                                disabled={approvingId === t.id}
                                onClick={() => handleTestAndApprove(t)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
                              >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                {approvingId === t.id
                                  ? 'Adding...'
                                  : `Test & Approve (+${meta.quantity})`}
                              </button>
                            )}
                            {meta?.tested && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <ShieldCheck className="w-3 h-3" />
                                Tested &amp; Added (+{meta.quantity})
                              </span>
                            )}
                          </div>
                          {replyingId === t.id && (
                            <div className="flex items-center gap-1.5 pt-1">
                              <input
                                type="text"
                                value={replyText}
                                onChange={(e) => setReplyText(e.target.value)}
                                placeholder="Write update or reply..."
                                className="px-2.5 py-1 text-xs border border-slate-200 rounded-lg flex-1"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveReply(t)}
                                className="px-2.5 py-1 text-xs font-semibold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                              >
                                Send
                              </button>
                            </div>
                          )}
                          {t.updatedAt && (
                            <div className="text-[11px] font-medium text-slate-700">
                              Updated: {new Date(t.updatedAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right align-top">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openEditModal(t)}
                              title="Edit Task"
                              className="p-1.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 hover:text-blue-700 hover:bg-slate-200 transition"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingTask(t)}
                              title="Delete Task"
                              className="p-1.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-600 hover:text-rose-700 hover:bg-rose-100 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h2 className="text-lg font-bold text-slate-900">
                {editingTask ? 'Edit Production Task' : 'Assign Production Task'}
              </h2>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingTask(null);
                }}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAssignTask} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Product (for auto stock addition after testing)
                </label>
                <ProductSearchInput
                  products={products}
                  value={selectedProductId}
                  onChange={(id) => setSelectedProductId(id)}
                  placeholder="Search product by name, code, or SKU..."
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Quantity to Produce
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={targetQty}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '' || /^\d*$/.test(val)) {
                        setTargetQty(val);
                      }
                    }}
                    placeholder="e.g., 100"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assign To
                  </label>
                  <select
                    value={assignedUser}
                    onChange={(e) => setAssignedUser(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    {PRODUCTION_STAFF.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Task Title (Optional if product &amp; qty selected)
                </label>
                <input
                  type="text"
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="e.g., Assemble 100 cables"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as any)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Notes (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingTask(null);
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting
                    ? editingTask
                      ? 'Saving...'
                      : 'Assigning...'
                    : editingTask
                    ? 'Save Changes'
                    : 'Send Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deletingTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Trash2 className="w-5 h-5 text-rose-600" />
                Delete Task
              </h2>
              <button
                type="button"
                onClick={() => setDeletingTask(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-sm text-slate-600">
              Are you sure you want to permanently delete{' '}
              <span className="font-semibold text-slate-900">{deletingTask.task}</span> assigned to{' '}
              <span className="font-medium text-slate-800">{deletingTask.assignedUser}</span>?
            </p>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setDeletingTask(null)}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteTask}
                disabled={isDeleting}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-600 rounded-lg hover:bg-rose-700 disabled:opacity-50"
              >
                {isDeleting ? 'Deleting...' : 'Delete Task'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
