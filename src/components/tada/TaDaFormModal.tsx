import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Compass, DollarSign, Users, Info } from 'lucide-react';
import { Modal, Input, Select, Textarea, DatePicker, Button } from '../common';
import { 
  TaDaBillRecord, 
  CreateTaDaBillInput, 
  UpdateTaDaBillInput, 
  TaDaStatus,
  CreateTaDaItemInput,
  EmployeeRecord
} from '../../types';
import { fetchNextTaDaBillNo } from '../../services/taDaService';
import { fetchEmployees } from '../../services/employeeService';

export interface TaDaEmployeePrefill {
  employeeName: string;
  designation?: string | null;
  employeeId?: string | null;
  department?: string | null;
}

interface TaDaFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTaDaBillInput | UpdateTaDaBillInput) => Promise<void>;
  initialData?: TaDaBillRecord | null;
  existingBills?: TaDaBillRecord[];
  prefillEmployee?: TaDaEmployeePrefill | null;
  isSubmitting?: boolean;
}

const normalizeKey = (val?: string | null) =>
  (val || '').trim().toLowerCase().replace(/\s+/g, ' ');

export const TaDaFormModal: React.FC<TaDaFormModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  initialData,
  existingBills = [],
  prefillEmployee = null,
  isSubmitting = false,
}) => {
  const [billNo, setBillNo] = useState('');
  const [submissionDate, setSubmissionDate] = useState(new Date().toISOString().split('T')[0]);
  const [employeeName, setEmployeeName] = useState('');
  const [designation, setDesignation] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [department, setDepartment] = useState('Service & Maintenance');
  const [status, setStatus] = useState<TaDaStatus>('PENDING');

  // Signatures
  const [receivedBy, setReceivedBy] = useState('');
  const [checkedBy, setCheckedBy] = useState('Account');
  const [approvedBy, setApprovedBy] = useState('Management');
  const [remarks, setRemarks] = useState('');

  // Registered employees for quick-fill dropdown
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);

  // Items
  const [items, setItems] = useState<CreateTaDaItemInput[]>([
    {
      sl: 1,
      date: new Date().toISOString().split('T')[0],
      particular: '',
      vehicleName: 'CNG Auto',
      qty: 1,
      unitTaka: 0,
      totalTaka: 0,
      checkedBy: 'Admin',
    },
  ]);

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load registered employees when modal opens
  useEffect(() => {
    if (!isOpen) return;
    fetchEmployees({ limit: 200 })
      .then((res) => setEmployees(res.items || []))
      .catch(() => {
        // Non-blocking fallback
      });
  }, [isOpen]);

  // Combine employees from Employee Management and existing TA/DA bills for quick-select
  const employeeOptions = useMemo(() => {
    const map = new Map<string, TaDaEmployeePrefill & { hasExistingTaDa: boolean }>();

    for (const b of existingBills) {
      const key = normalizeKey(b.employeeId) || normalizeKey(b.employeeName);
      if (!key) continue;
      map.set(key, {
        employeeName: b.employeeName,
        designation: b.designation || '',
        employeeId: b.employeeId || '',
        department: b.department || 'Service & Maintenance',
        hasExistingTaDa: true,
      });
    }

    for (const emp of employees) {
      const idKey = normalizeKey(emp.employeeId);
      const nameKey = normalizeKey(emp.name);
      const existing = (idKey && map.get(idKey)) || (nameKey && map.get(nameKey));
      if (!existing) {
        const key = idKey || nameKey;
        if (key) {
          map.set(key, {
            employeeName: emp.name,
            designation: emp.designation || '',
            employeeId: emp.employeeId || '',
            department: emp.department || 'Service & Maintenance',
            hasExistingTaDa: false,
          });
        }
      }
    }

    return Array.from(map.entries()).map(([key, info]) => ({
      key,
      ...info,
    }));
  }, [employees, existingBills]);

  // Detect if we are adding a new TA/DA for a user who ALREADY has a TA/DA record
  const matchedExistingBill = useMemo(() => {
    if (initialData) return null;
    const normId = normalizeKey(employeeId);
    const normName = normalizeKey(employeeName);
    if (!normId && !normName) return null;

    if (normId) {
      const byId = existingBills.find((b) => normalizeKey(b.employeeId) === normId);
      if (byId) return byId;
    }
    if (normName) {
      const byName = existingBills.find((b) => normalizeKey(b.employeeName) === normName);
      if (byName) return byName;
    }
    return null;
  }, [initialData, employeeId, employeeName, existingBills]);

  useEffect(() => {
    if (initialData) {
      setBillNo(initialData.billNo || '');
      setSubmissionDate(initialData.submissionDate ? initialData.submissionDate.split('T')[0] : '');
      setEmployeeName(initialData.employeeName || '');
      setDesignation(initialData.designation || '');
      setEmployeeId(initialData.employeeId || '');
      setDepartment(initialData.department || 'Service & Maintenance');
      setStatus(initialData.status || 'PENDING');
      setReceivedBy(initialData.receivedBy || initialData.employeeName || '');
      setCheckedBy(initialData.checkedBy || 'Account');
      setApprovedBy(initialData.approvedBy || 'Management');
      setRemarks(initialData.remarks || '');
      if (initialData.items && initialData.items.length > 0) {
        setItems(
          initialData.items.map((it, idx) => ({
            sl: it.sl || idx + 1,
            date: it.date ? it.date.split('T')[0] : '',
            particular: it.particular || '',
            vehicleName: it.vehicleName || '',
            qty: Number(it.qty) || 1,
            unitTaka: Number(it.unitTaka) || 0,
            totalTaka: Number(it.totalTaka) || 0,
            checkedBy: it.checkedBy || 'Admin',
          }))
        );
      } else {
        setItems([
          {
            sl: 1,
            date: new Date().toISOString().split('T')[0],
            particular: '',
            vehicleName: 'CNG Auto',
            qty: 1,
            unitTaka: 0,
            totalTaka: 0,
            checkedBy: 'Admin',
          },
        ]);
      }
    } else {
      // Create new (or add more to a prefilled employee)
      setSubmissionDate(new Date().toISOString().split('T')[0]);
      setEmployeeName(prefillEmployee?.employeeName || '');
      setDesignation(prefillEmployee?.designation || '');
      setEmployeeId(prefillEmployee?.employeeId || '');
      setDepartment(prefillEmployee?.department || 'Service & Maintenance');
      setStatus('PENDING');
      setReceivedBy(prefillEmployee?.employeeName || '');
      setCheckedBy('Account');
      setApprovedBy('Management');
      setRemarks('');
      setItems([
        {
          sl: 1,
          date: new Date().toISOString().split('T')[0],
          particular: '',
          vehicleName: 'CNG Auto',
          qty: 1,
          unitTaka: 0,
          totalTaka: 0,
          checkedBy: 'Admin',
        },
      ]);

      fetchNextTaDaBillNo()
        .then((no) => setBillNo(no))
        .catch(() => {
          const year = new Date().getFullYear();
          setBillNo(`TADA-${year}-0001`);
        });
    }
    setErrors({});
  }, [initialData, prefillEmployee, isOpen]);

  const handleQuickSelectEmployee = (selectedKey: string) => {
    if (!selectedKey) return;
    const found = employeeOptions.find((opt) => opt.key === selectedKey);
    if (!found) return;
    setEmployeeName(found.employeeName);
    setDesignation(found.designation || '');
    setEmployeeId(found.employeeId || '');
    setDepartment(found.department || 'Service & Maintenance');
    setReceivedBy(found.employeeName);
  };

  // Build Received By dropdown options from registered employees + current value if custom
  const receivedByOptions = useMemo(() => {
    const names = new Set<string>();
    const opts: { value: string; label: string }[] = [
      { value: '', label: 'Select Employee...' },
    ];

    for (const opt of employeeOptions) {
      if (opt.employeeName && !names.has(opt.employeeName)) {
        names.add(opt.employeeName);
        opts.push({
          value: opt.employeeName,
          label: opt.employeeId
            ? `${opt.employeeName} (${opt.employeeId})`
            : opt.employeeName,
        });
      }
    }

    if (employeeName.trim() && !names.has(employeeName.trim())) {
      names.add(employeeName.trim());
      opts.push({ value: employeeName.trim(), label: employeeName.trim() });
    }

    if (receivedBy.trim() && !names.has(receivedBy.trim())) {
      names.add(receivedBy.trim());
      opts.push({ value: receivedBy.trim(), label: receivedBy.trim() });
    }

    return opts;
  }, [employeeOptions, employeeName, receivedBy]);

  const handleItemChange = (index: number, field: keyof CreateTaDaItemInput, value: string | number) => {
    setItems((prev) => {
      const updated = [...prev];
      const current = { ...updated[index], [field]: value };

      if (field === 'qty' || field === 'unitTaka') {
        const qty = field === 'qty' ? Number(value) || 0 : Number(current.qty) || 0;
        const unitTaka = field === 'unitTaka' ? Number(value) || 0 : Number(current.unitTaka) || 0;
        current.totalTaka = qty * unitTaka;
      }

      updated[index] = current;
      return updated;
    });
  };

  const handleAddItem = () => {
    setItems((prev) => [
      ...prev,
      {
        sl: prev.length + 1,
        date: submissionDate,
        particular: '',
        vehicleName: 'CNG Auto',
        qty: 1,
        unitTaka: 0,
        totalTaka: 0,
        checkedBy: 'Admin',
      },
    ]);
  };

  const handleRemoveItem = (index: number) => {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index).map((it, idx) => ({ ...it, sl: idx + 1 })));
  };

  const grandTotal = items.reduce((sum, it) => sum + (Number(it.totalTaka) || 0), 0);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!employeeName.trim()) {
      newErrors.employeeName = 'Employee name is required';
    }

    const effectiveBillNo = matchedExistingBill ? matchedExistingBill.billNo : billNo;
    if (!effectiveBillNo.trim()) {
      newErrors.billNo = 'Bill number is required';
    }

    const validItems = items.filter((it) => it.particular.trim().length > 0);
    if (validItems.length === 0) {
      newErrors.items = 'At least one line item with particular / travel details is required';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const payload: CreateTaDaBillInput = {
      billNo: effectiveBillNo,
      submissionDate,
      employeeName: employeeName.trim(),
      designation: designation.trim() || undefined,
      employeeId: employeeId.trim() || undefined,
      department: department.trim() || undefined,
      status,
      receivedBy: receivedBy.trim() || undefined,
      checkedBy: checkedBy.trim() || undefined,
      approvedBy: approvedBy.trim() || undefined,
      remarks: remarks.trim() || undefined,
      items: validItems.map((it, idx) => ({
        sl: idx + 1,
        date: it.date || undefined,
        particular: it.particular.trim(),
        vehicleName: it.vehicleName?.trim() || undefined,
        qty: Number(it.qty) || 1,
        unitTaka: Number(it.unitTaka) || 0,
        totalTaka: (Number(it.qty) || 1) * (Number(it.unitTaka) || 0),
        checkedBy: it.checkedBy?.trim() || undefined,
      })),
    };

    await onSubmit(payload);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        initialData
          ? `Edit TA/DA Claim: ${initialData.billNo} (${initialData.employeeName})`
          : matchedExistingBill
          ? `Add TA/DA Entries to ${matchedExistingBill.employeeName} (${matchedExistingBill.billNo})`
          : 'Submit New TA/DA Claim Bill'
      }
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Section 1: Bill Header & Employee Info */}
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#002060] flex items-center gap-1.5">
              <Compass className="w-4 h-4 text-[#002060]" />
              Employee &amp; Bill Submission Info
            </h4>

            {/* Quick Select Existing Employee */}
            {!initialData && employeeOptions.length > 0 && (
              <div className="flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                <select
                  className="text-xs px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 max-w-[260px]"
                  value=""
                  onChange={(e) => handleQuickSelectEmployee(e.target.value)}
                >
                  <option value="">Quick Select Employee...</option>
                  {employeeOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.employeeName}
                      {opt.employeeId ? ` (${opt.employeeId})` : ''}
                      {opt.hasExistingTaDa ? ' ★ Has TA/DA' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Info Banner when appending to same employee's consolidated TA/DA */}
          {matchedExistingBill && (
            <div className="mb-3 p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-900 text-xs flex items-start gap-2.5">
              <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-bold">
                  Existing TA/DA Sheet Found — {matchedExistingBill.billNo} ({(matchedExistingBill.items || []).length} entries, ৳ {Number(matchedExistingBill.totalAmount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })})
                </div>
                <p className="text-[11px] text-blue-800 mt-0.5">
                  একই ইউজারের জন্য নতুন TA/DA এন্ট্রিগুলো স্বয়ংক্রিয়ভাবে তাঁর একই তালিকায় যুক্ত হবে এবং একটি Excel শিটে লিস্ট আকারে সংরক্ষিত থাকবে।
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label={matchedExistingBill ? 'Voucher No. (Auto-Linked)' : 'Bill No.'}
              value={matchedExistingBill ? matchedExistingBill.billNo : billNo}
              onChange={(e) => setBillNo(e.target.value)}
              placeholder="e.g. TADA-2026-0001"
              required
              disabled={Boolean(matchedExistingBill)}
              error={errors.billNo}
            />

            <DatePicker
              label="Bill Submission Date"
              value={submissionDate}
              onChange={(e) => setSubmissionDate(e.target.value)}
              required
            />

            <Select
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaDaStatus)}
              options={[
                { value: 'PENDING', label: 'PENDING' },
                { value: 'APPROVED', label: 'APPROVED' },
                { value: 'PAID', label: 'PAID' },
                { value: 'REJECTED', label: 'REJECTED' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mt-3">
            <Input
              label="Name of Employee"
              value={employeeName}
              onChange={(e) => setEmployeeName(e.target.value)}
              placeholder="e.g. Engr. Tanvir Ahmed"
              required
              error={errors.employeeName}
            />

            <Input
              label="Designation"
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              placeholder="e.g. Senior Service Engineer"
            />

            <Input
              label="Employee ID"
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              placeholder="e.g. EMP-102"
            />

            <Input
              label="Department"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="e.g. Service & Maintenance"
            />
          </div>
        </div>

        {/* Section 2: Line Items Table */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                TA/DA Claim Particulars &amp; Travel Expenses
              </h4>
              <p className="text-[11px] text-slate-500">Add dates, destinations, transport vehicles, and amounts</p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={Plus}
              onClick={handleAddItem}
            >
              Add Expense Row
            </Button>
          </div>

          {errors.items && (
            <p className="text-xs text-rose-500 mb-2 font-medium">{errors.items}</p>
          )}

          <div className="space-y-2 border border-slate-200 p-3 rounded-lg bg-slate-50/50">
            {items.map((item, idx) => (
              <div key={idx} className="flex flex-col sm:flex-row items-stretch sm:items-start gap-2 bg-white p-2.5 rounded border border-slate-200">
                <div className="w-6 pt-2 text-center text-xs font-bold text-slate-500">
                  {matchedExistingBill ? (matchedExistingBill.items || []).length + idx + 1 : idx + 1}
                </div>
                
                <div className="w-36">
                  <DatePicker
                    value={item.date || ''}
                    onChange={(e) => handleItemChange(idx, 'date', e.target.value)}
                  />
                </div>

                <div className="flex-1">
                  <Input
                    placeholder="Particular / Journey Details (e.g. Badda to Popular Hospital)"
                    value={item.particular}
                    onChange={(e) => handleItemChange(idx, 'particular', e.target.value)}
                    required
                  />
                </div>

                <div className="w-32">
                  <Input
                    placeholder="Vehicle Name"
                    value={item.vehicleName || ''}
                    onChange={(e) => handleItemChange(idx, 'vehicleName', e.target.value)}
                  />
                </div>

                <div className="w-16">
                  <Input
                    type="number"
                    min="1"
                    placeholder="Qty"
                    value={item.qty}
                    onChange={(e) => handleItemChange(idx, 'qty', e.target.value)}
                    required
                  />
                </div>

                <div className="w-24">
                  <Input
                    type="number"
                    min="0"
                    placeholder="Unit Tk"
                    value={item.unitTaka}
                    onChange={(e) => handleItemChange(idx, 'unitTaka', e.target.value)}
                    required
                  />
                </div>

                <div className="w-24 pt-2 text-right font-mono font-bold text-xs text-[#002060]">
                  ৳ {((Number(item.qty) || 1) * (Number(item.unitTaka) || 0)).toLocaleString('en-IN')}
                </div>

                <button
                  type="button"
                  onClick={() => handleRemoveItem(idx)}
                  disabled={items.length <= 1}
                  className="p-2 text-slate-400 hover:text-rose-600 disabled:opacity-30 disabled:cursor-not-allowed transition-colors self-center sm:self-auto"
                  title="Remove row"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Grand Total Summary Box */}
          <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-100 p-3 rounded-lg border border-slate-300">
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wide">
              {matchedExistingBill ? 'New Entries Amount:' : 'Total Claim Amount:'}
            </span>
            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1.5 font-mono text-base font-black text-[#002060]">
                <DollarSign className="w-4 h-4 text-emerald-600" />
                <span>৳ {grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              {matchedExistingBill && (
                <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md font-mono">
                  Combined Total: ৳ {(Number(matchedExistingBill.totalAmount || 0) + grandTotal).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Section 3: Signatures & Verification */}
        <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-3">
            Signatures &amp; Verification
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Received By"
              value={receivedBy}
              onChange={(e) => setReceivedBy(e.target.value)}
              options={receivedByOptions}
            />
            <Input
              label="Checked By"
              value={checkedBy}
              onChange={(e) => setCheckedBy(e.target.value)}
              placeholder="Account"
            />
            <Input
              label="Approved By"
              value={approvedBy}
              onChange={(e) => setApprovedBy(e.target.value)}
              placeholder="Management"
            />
          </div>

          <div className="mt-3">
            <Textarea
              label="Remarks / Note"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Approved for field maintenance journey reimbursement."
              rows={2}
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            {initialData
              ? 'Update Claim'
              : matchedExistingBill
              ? 'Add to Existing TA/DA Sheet'
              : 'Save & Submit Claim'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
