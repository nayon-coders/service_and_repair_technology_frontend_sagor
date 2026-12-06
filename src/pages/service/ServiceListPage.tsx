import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Wrench, 
  TrendingUp, 
  Layers, 
  CheckCircle2, 
  AlertCircle,
  X,
  Loader2,
  DollarSign
} from 'lucide-react';
import { Button } from '../../components/common';
import { ServiceCatalogItem, CreateServiceInput } from '../../types';
import { 
  fetchServices, 
  createService, 
  updateService, 
  deleteService 
} from '../../services/serviceCatalogService';
import { usePermission } from '../../hooks/usePermission';

export const ServiceListPage: React.FC = () => {
  const { canCreate, canEdit, canDelete } = usePermission();
  const allowCreate = canCreate('service.services');
  const allowEdit = canEdit('service.services');
  const allowDelete = canDelete('service.services');
  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingService, setEditingService] = useState<ServiceCatalogItem | null>(null);
  const [formData, setFormData] = useState<CreateServiceInput>({
    name: '',
    price: 0,
    category: 'Hardware Repair',
    description: '',
  });
  const [formSubmitting, setFormSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Delete Confirmation State
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);

  // Feedback Notification
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchServices();
      setServices(data);
    } catch (err: unknown) {
      const e = err as Error;
      setError(e.message || 'সার্ভিস তালিকা লোড করা যায়নি');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreateModal = () => {
    setEditingService(null);
    setFormData({
      name: '',
      price: 0,
      category: 'Hardware Repair',
      description: '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (service: ServiceCatalogItem) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      price: service.price,
      category: service.category || 'Hardware Repair',
      description: service.description || '',
    });
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!formData.name.trim()) {
      setFormError('সার্ভিসের নাম প্রদান করুন');
      return;
    }

    if (isNaN(Number(formData.price)) || Number(formData.price) < 0) {
      setFormError('সঠিক সার্ভিস ফি প্রদান করুন (০ বা তার বেশি)');
      return;
    }

    setFormSubmitting(true);
    try {
      if (editingService) {
        const updated = await updateService(editingService.id, {
          name: formData.name.trim(),
          price: Number(formData.price),
          category: formData.category,
          description: formData.description?.trim(),
        });
        setServices((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
        setFeedback({ type: 'success', message: 'সার্ভিস সফলভাবে আপডেট করা হয়েছে!' });
      } else {
        const created = await createService({
          name: formData.name.trim(),
          price: Number(formData.price),
          category: formData.category,
          description: formData.description?.trim(),
        });
        setServices((prev) => [created, ...prev]);
        setFeedback({ type: 'success', message: 'নতুন সার্ভিস সফলভাবে যুক্ত করা হয়েছে!' });
      }
      setIsModalOpen(false);
    } catch (err: unknown) {
      const e = err as Error;
      setFormError(e.message || 'সার্ভিস সংরক্ষণ করতে সমস্যা হয়েছে');
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleDeleteConfirm = async (id: string) => {
    setIsDeleting(true);
    try {
      await deleteService(id);
      setServices((prev) => prev.filter((s) => s.id !== id));
      setFeedback({ type: 'success', message: 'সার্ভিস সফলভাবে ডিলিট করা হয়েছে!' });
      setDeletingId(null);
    } catch (err: unknown) {
      const e = err as Error;
      setFeedback({ type: 'error', message: e.message || 'সার্ভিস ডিলিট করা যায়নি' });
    } finally {
      setIsDeleting(false);
    }
  };

  // Filtered services based on search
  const filteredServices = services.filter((s) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      (s.category && s.category.toLowerCase().includes(q)) ||
      (s.description && s.description.toLowerCase().includes(q)) ||
      s.price.toString().includes(q)
    );
  });

  // Calculate statistics
  const totalCount = services.length;
  const avgPrice = totalCount > 0 
    ? Math.round(services.reduce((acc, curr) => acc + Number(curr.price || 0), 0) / totalCount)
    : 0;
  const categoriesCount = new Set(services.map((s) => s.category).filter(Boolean)).size;

  return (
    <div className="space-y-6">
      {/* Top Banner & Title */}
      <div className="bg-white/95 backdrop-blur-md p-6 rounded-2xl border border-slate-200/90 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-200 shadow-xs">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                  Service List
                </h1>
                <span className="bg-blue-100 text-blue-800 text-[11px] font-bold px-2.5 py-0.5 rounded-full border border-blue-200">
                  Standard Tariff
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                ল্যাব সার্ভিস ও রিপেয়ারিং ফি তালিকা (বিল ভাউচার ও রিকুইজিশনে অটো-সাজেস্ট হবে)
              </p>
            </div>
          </div>
        </div>

        {allowCreate && (
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="primary"
              leftIcon={Plus}
              onClick={openCreateModal}
              className="shadow-sm font-semibold"
            >
              Add New Service
            </Button>
          </div>
        )}
      </div>

      {/* Feedback Alert */}
      {feedback && (
        <div
          className={`p-4 rounded-xl flex items-center justify-between gap-3 text-sm animate-in fade-in duration-200 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-slate-400 hover:text-slate-600 p-1"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Stats Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white/95 backdrop-blur-md p-4 rounded-xl border border-slate-200/90 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center border border-indigo-100">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Registered Services</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{totalCount} Services</p>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-xl border border-slate-200/90 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Average Service Rate</p>
            <p className="text-xl font-bold text-emerald-700 mt-0.5 font-mono">
              ৳ {avgPrice.toLocaleString()}
            </p>
          </div>
        </div>

        <div className="bg-white/95 backdrop-blur-md p-4 rounded-xl border border-slate-200/90 shadow-xs flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Categories / Departments</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{categoriesCount} Categories</p>
          </div>
        </div>
      </div>

      {/* Data Table Card */}
      <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Table Search & Actions Header */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50/70">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by service name, category..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium self-end sm:self-center">
            Showing <span className="font-bold text-slate-800">{filteredServices.length}</span> of {totalCount} items
          </div>
        </div>

        {/* Table Content */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <p className="text-xs font-medium">সার্ভিস তালিকা লোড হচ্ছে...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600">
            <AlertCircle className="w-6 h-6 mx-auto mb-2" />
            <p className="text-xs font-medium">{error}</p>
          </div>
        ) : filteredServices.length === 0 ? (
          <div className="p-12 text-center">
            <Wrench className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-700">কোনো সার্ভিস পাওয়া যায়নি</p>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery ? 'ভিন্ন কোনো কি-ওয়ার্ড দিয়ে সার্চ করুন।' : '"Add New Service" বাটনে ক্লিক করে নতুন সার্ভিস যোগ করুন।'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-100/90 text-slate-700 font-bold uppercase tracking-wider border-b border-slate-200">
                  <th className="py-3 px-4 w-12 text-center">SL</th>
                  <th className="py-3 px-4 min-w-[240px]">Service Name</th>
                  <th className="py-3 px-4 w-36">Category</th>
                  <th className="py-3 px-4 w-36 text-right">Standard Rate (৳)</th>
                  <th className="py-3 px-4 min-w-[200px]">Description</th>
                  <th className="py-3 px-4 w-28 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {filteredServices.map((service, idx) => (
                  <tr key={service.id} className="hover:bg-blue-50/40 transition-colors">
                    <td className="py-3 px-4 text-center font-bold text-slate-400">
                      {idx + 1}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 text-sm">
                        {service.name}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        ID: {service.id}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-block px-2 py-0.5 text-[11px] font-semibold rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                        {service.category || 'General'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span className="font-bold text-blue-700 font-mono text-sm">
                        ৳ {Number(service.price).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={service.description}>
                      {service.description || '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        {allowEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(service)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition"
                            title="Edit Service"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {allowDelete && (
                          <button
                            type="button"
                            onClick={() => setDeletingId(service.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition"
                            title="Delete Service"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {!allowEdit && !allowDelete && <span className="text-slate-300">—</span>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Service Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-md w-full overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
                  <Wrench className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">
                  {editingService ? 'Edit Service Details' : 'Add New Service'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-xl text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Service Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Calibration & PCB Overhaul"
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-medium"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Service Rate (৳) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    placeholder="e.g. 5000"
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold text-blue-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                  >
                    <option value="Hardware Repair">Hardware Repair</option>
                    <option value="Calibration">Calibration</option>
                    <option value="Maintenance">Maintenance</option>
                    <option value="Display / UI">Display / UI</option>
                    <option value="Power Supply">Power Supply</option>
                    <option value="Sensors">Sensors</option>
                    <option value="General Servicing">General Servicing</option>
                    <option value="Software / Firmware">Software / Firmware</option>
                    <option value="Mechanical">Mechanical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Description / Repair Scope
                </label>
                <textarea
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Optional technical notes, repair scope, or diagnosis details..."
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setIsModalOpen(false)}
                  disabled={formSubmitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={formSubmitting}
                  isLoading={formSubmitting}
                >
                  {editingService ? 'Update Service' : 'Save Service'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="text-base font-bold text-slate-900">Are you sure?</h3>
            <p className="text-xs text-slate-500 mt-1">
              আপনি কি এই সার্ভিসটি তালিকা থেকে মুছে ফেলতে চান?
            </p>
            <div className="mt-5 flex items-center justify-center gap-3">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDeletingId(null)}
                disabled={isDeleting}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => handleDeleteConfirm(deletingId)}
                isLoading={isDeleting}
              >
                Yes, Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
