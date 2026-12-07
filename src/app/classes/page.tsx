'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Layers, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { RecordStatusBadge } from '@/components/ui/StatusBadge';

export default function ClassesPage() {
  const { language, previewRole, branches, classes, students, teachers, addClass } = useApp();
  const canManage = ROLE_DEFINITIONS[previewRole].capabilities.canManageBranchesAndClasses;

  const [branchFilter, setBranchFilter] = useState('all');
  const [open, setOpen] = useState(false);

  const [branchId, setBranchId] = useState(branches[0]?.id ?? '');
  const [code, setCode] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [capacity, setCapacity] = useState(15);
  const [roomNumber, setRoomNumber] = useState('');
  const [teacherId, setTeacherId] = useState(teachers[0]?.id ?? '');

  const filteredClasses = useMemo(
    () =>
      branchFilter === 'all'
        ? classes
        : classes.filter((c) => c.branchId === branchFilter),
    [branchFilter, classes]
  );

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameBn.trim() || !nameEn.trim()) return;
    addClass({
      branchId,
      code,
      nameBn,
      nameEn,
      capacity,
      roomNumber: roomNumber || '১ম ভবন',
      assignedTeacherId: teacherId,
    });
    setCode('');
    setNameBn('');
    setNameEn('');
    setRoomNumber('');
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'শ্রেণি ব্যবস্থাপনা' : 'Class Management'}
        subtitle={
          language === 'bn'
            ? 'নূরানী (শিশু–তৃতীয়), হিফজ বিভাগ এবং ইসলামী (চতুর্থ–দশম) শ্রেণি কাঠামো'
            : 'Configurable classes across Noorani (Shishu–Third), Hifz, and Islami (Fourth–Tenth)'
        }
        actions={
          canManage ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640]"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন শ্রেণি যোগ করুন' : 'Add Class'}</span>
            </button>
          ) : null
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E2E7E1] bg-white p-3.5">
        <button
          type="button"
          onClick={() => setBranchFilter('all')}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
            branchFilter === 'all'
              ? 'bg-[#0F6E52] text-white'
              : 'bg-[#F7F8F6] text-[#22332D] hover:bg-[#EAF2ED]'
          }`}
        >
          {pickText(UI_LABELS.allBranches, language)}
        </button>
        {branches.map((b) => (
          <button
            key={b.id}
            type="button"
            onClick={() => setBranchFilter(b.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
              branchFilter === b.id
                ? 'bg-[#0F6E52] text-white'
                : 'bg-[#F7F8F6] text-[#22332D] hover:bg-[#EAF2ED]'
            }`}
          >
            {pickText(b.name, language)}
          </button>
        ))}
      </div>

      <div className="rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E7E1] text-xs font-semibold text-[#55665F]">
                <th className="py-2.5 pr-4">{language === 'bn' ? 'কোড' : 'Code'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'শ্রেণির নাম' : 'Class Name'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'বিভাগ' : 'Branch'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'শ্রেণি শিক্ষক' : 'Class Teacher'}</th>
                <th className="py-2.5 pr-4">{language === 'bn' ? 'কক্ষ' : 'Room'}</th>
                <th className="py-2.5 pr-4 text-right">{language === 'bn' ? 'শিক্ষার্থী / আসন' : 'Enrolled / Cap'}</th>
                <th className="py-2.5 text-right">{language === 'bn' ? 'অবস্থা' : 'Status'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF2EE]">
              {filteredClasses.map((cls) => {
                const branch = branches.find((b) => b.id === cls.branchId);
                const teacher = teachers.find((t) => t.id === cls.assignedTeacherId);
                const enrolled = students.filter(
                  (s) => s.classId === cls.id && s.status === 'active'
                ).length;
                return (
                  <tr key={cls.id} className="hover:bg-[#FAFBF9]">
                    <td className="py-3 pr-4">
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-0.5 text-xs font-bold text-[#0F6E52]">
                        <Layers className="h-3 w-3" />
                        {cls.code}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-semibold text-[#16211D]">
                      {pickText(cls.name, language)}
                    </td>
                    <td className="py-3 pr-4 text-[#55665F]">
                      {branch ? pickText(branch.name, language) : '-'}
                    </td>
                    <td className="py-3 pr-4 text-[#22332D]">
                      {teacher ? pickText(teacher.name, language) : '-'}
                    </td>
                    <td className="py-3 pr-4 text-xs text-[#55665F]">
                      {cls.roomNumber ?? '-'}
                    </td>
                    <td className="py-3 pr-4 text-right font-semibold tabular-nums text-[#16211D]">
                      {formatNum(enrolled, language)} / {formatNum(cls.capacity, language)}
                    </td>
                    <td className="py-3 text-right">
                      <RecordStatusBadge status={cls.status} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ModalDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={language === 'bn' ? 'নতুন শ্রেণি যোগ করুন' : 'Add Configurable Class'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'বিভাগ' : 'Branch'} *
            </label>
            <select
              value={branchId}
              onChange={(e) => setBranchId(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {pickText(b.name, language)}
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শ্রেণি কোড' : 'Class Code'} *
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="ISL-11"
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'আসন সংখ্যা' : 'Capacity'} *
              </label>
              <input
                type="number"
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value) || 10)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'শ্রেণির নাম (বাংলা)' : 'Class Name (Bengali)'} *
            </label>
            <input
              type="text"
              required
              value={nameBn}
              onChange={(e) => setNameBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'শ্রেণির নাম (ইংরেজি)' : 'Class Name (English)'} *
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'দায়িত্বপ্রাপ্ত শিক্ষক' : 'Assigned Teacher'}
              </label>
              <select
                value={teacherId}
                onChange={(e) => setTeacherId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {pickText(t.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'কক্ষ নম্বর' : 'Room Number'}
              </label>
              <input
                type="text"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-lg border border-[#D4DDD5] px-4 py-2 text-xs font-semibold text-[#55665F]"
            >
              {pickText(UI_LABELS.cancel, language)}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#0F6E52] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
            >
              {pickText(UI_LABELS.savePreview, language)}
            </button>
          </div>
        </form>
      </ModalDrawer>
    </div>
  );
}
