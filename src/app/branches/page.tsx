'use client';

import { useState, type FormEvent } from 'react';
import { Building2, Plus } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { ROLE_DEFINITIONS } from '@/config/permissions';
import { formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { RecordStatusBadge } from '@/components/ui/StatusBadge';

export default function BranchesPage() {
  const { language, previewRole, branches, classes, students, teachers, addBranch } = useApp();
  const canManage = ROLE_DEFINITIONS[previewRole].capabilities.canManageBranchesAndClasses;

  const [open, setOpen] = useState(false);
  const [code, setCode] = useState('');
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [descBn, setDescBn] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !nameBn.trim() || !nameEn.trim()) return;
    addBranch({
      code,
      nameBn,
      nameEn,
      descriptionBn: descBn || nameBn,
      descriptionEn: descBn || nameEn,
    });
    setCode('');
    setNameBn('');
    setNameEn('');
    setDescBn('');
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={language === 'bn' ? 'বিভাগ ব্যবস্থাপনা' : 'Branch Configuration'}
        subtitle={
          language === 'bn'
            ? 'নূরানী, হিফজ ও ইসলামী বিভাগ — ভবিষ্যতে নতুন বিভাগ যোগ করার উপযোগী কাঠামো'
            : 'Configurable institutional branches (Noorani, Hifz, Islami) ready for future expansion'
        }
        actions={
          canManage ? (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0F6E52] px-4 py-2 text-sm font-semibold text-white hover:bg-[#0B5640]"
            >
              <Plus className="h-4 w-4" />
              <span>{language === 'bn' ? 'নতুন বিভাগ যোগ করুন' : 'Add Branch'}</span>
            </button>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {branches.map((branch) => {
          const branchClasses = classes.filter((c) => c.branchId === branch.id);
          const branchStudents = students.filter(
            (s) => s.branchId === branch.id && s.status === 'active'
          );
          const head = teachers.find((t) => t.id === branch.headTeacherId);

          return (
            <div
              key={branch.id}
              className="flex flex-col justify-between rounded-xl border border-[#E2E7E1] bg-white p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-[#0F6E52]">
                    <Building2 className="h-3.5 w-3.5" />
                    <span>{branch.code}</span>
                  </span>
                  <RecordStatusBadge status={branch.status} />
                </div>

                <h2 className="mt-3 text-lg font-bold text-[#16211D]">
                  {pickText(branch.name, language)}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[#55665F]">
                  {pickText(branch.description, language)}
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#FAFBF9] p-3 text-xs">
                  <div>
                    <p className="text-[#55665F]">{language === 'bn' ? 'শ্রেণি সংখ্যা' : 'Classes'}</p>
                    <p className="mt-0.5 text-base font-bold text-[#16211D]">
                      {formatNum(branchClasses.length, language)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#55665F]">{language === 'bn' ? 'সক্রিয় শিক্ষার্থী' : 'Students'}</p>
                    <p className="mt-0.5 text-base font-bold text-[#0F6E52]">
                      {formatNum(branchStudents.length, language)}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 border-t border-[#EEF2EE] pt-3 text-xs">
                <p className="font-semibold text-[#55665F]">
                  {language === 'bn' ? 'শ্রেণিসমূহ:' : 'Classes:'}{' '}
                  <span className="font-normal text-[#16211D]">
                    {branchClasses.length > 0
                      ? branchClasses.map((c) => pickText(c.name, language)).join(', ')
                      : language === 'bn'
                        ? 'এখনো যুক্ত হয়নি'
                        : 'None yet'}
                  </span>
                </p>
                {head ? (
                  <p className="mt-1 text-[#55665F]">
                    {language === 'bn' ? 'বিভাগীয় প্রধান:' : 'Head:'} {pickText(head.name, language)}
                  </p>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>

      <ModalDrawer
        open={open}
        onClose={() => setOpen(false)}
        title={language === 'bn' ? 'নতুন বিভাগ যোগ করুন' : 'Add Configurable Branch'}
        maxWidthClass="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-sm">
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'বিভাগ কোড (যেমন: QIR)' : 'Branch Code (e.g. QIR)'} *
            </label>
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'বিভাগের নাম (বাংলা)' : 'Branch Name (Bengali)'} *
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
              {language === 'bn' ? 'বিভাগের নাম (ইংরেজি)' : 'Branch Name (English)'} *
            </label>
            <input
              type="text"
              required
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">
              {language === 'bn' ? 'সংক্ষিপ্ত বিবরণ' : 'Description'}
            </label>
            <textarea
              rows={2}
              value={descBn}
              onChange={(e) => setDescBn(e.target.value)}
              className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
            />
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
