'use client';

import { useMemo, useState } from 'react';
import { ArrowDownToLine, BookOpenCheck, CircleDollarSign, Plus, Printer, ReceiptText, Wallet } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';
import { useApp } from '@/context/AppContext';
import { formatPoisha, getFeeRecordStatus, getRecordPaidPoisha, parseMoneyToPoisha } from '@/lib/finance';
import { formatDateLocalized, formatNum, pickText } from '@/lib/i18n';
import type { AccountEntryType, FeeCategoryKind, FeePayment, FinanceState, PaymentMethod, StudentFeeAdjustment } from '@/types/domain';

type Section = 'fees' | 'configuration' | 'accounts';
const today = () => new Date().toISOString().slice(0, 10);
const monthNow = () => today().slice(0, 7);

export function FinanceManagementView() {
  const { language, previewRole, previewGuardianId, guardians, students, branches, classes, finance, updateFinance } = useApp();
  const bn = language === 'bn';
  const isAdmin = previewRole === 'super_admin';
  const [section, setSection] = useState<Section>('fees');
  const [month, setMonth] = useState(monthNow());
  const [selectedReceipt, setSelectedReceipt] = useState<FeePayment | null>(null);
  const [notice, setNotice] = useState('');
  const [feeName, setFeeName] = useState('');
  const [feeKind, setFeeKind] = useState<FeeCategoryKind>('monthly');
  const [ruleCategoryId, setRuleCategoryId] = useState('');
  const [ruleBranchId, setRuleBranchId] = useState('');
  const [ruleClassId, setRuleClassId] = useState('');
  const [ruleResidential, setRuleResidential] = useState(true);
  const [ruleAmount, setRuleAmount] = useState('');
  const [ruleEffective, setRuleEffective] = useState(today());
  const [adjustStudentId, setAdjustStudentId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustKind, setAdjustKind] = useState<StudentFeeAdjustment['kind']>('discount');
  const [adjustReason, setAdjustReason] = useState('');
  const [collectionId, setCollectionId] = useState('');
  const [collectionAmount, setCollectionAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [paymentDate, setPaymentDate] = useState(today());
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentRemarks, setPaymentRemarks] = useState('');
  const [accountType, setAccountType] = useState<AccountEntryType>('income');
  const [accountCategory, setAccountCategory] = useState('');
  const [accountCategoryName, setAccountCategoryName] = useState('');
  const [accountAmount, setAccountAmount] = useState('');
  const [accountDescription, setAccountDescription] = useState('');
  const [accountDate, setAccountDate] = useState(today());
  const [accountMethod, setAccountMethod] = useState<PaymentMethod>('cash');
  const [reportFrom, setReportFrom] = useState(`${monthNow()}-01`);
  const [reportTo, setReportTo] = useState(today());

  const guardian = guardians.find((item) => item.id === previewGuardianId);
  const visibleStudents = isAdmin
    ? students.filter((student) => student.status === 'active')
    : students.filter((student) => guardian?.linkedStudentIds.includes(student.id));
  const visibleStudentIds = new Set(visibleStudents.map((student) => student.id));
  const visibleRecords = finance.feeRecords.filter((record) => visibleStudentIds.has(record.studentId));
  const monthRecords = visibleRecords.filter((record) => record.month === month);
  const visiblePayments = finance.feePayments.filter((payment) => visibleStudentIds.has(payment.studentId));
  const selectedRecord = finance.feeRecords.find((record) => record.id === collectionId);
  const selectedPaid = selectedRecord ? getRecordPaidPoisha(selectedRecord.id, finance.feePayments) : 0;
  const selectedDue = selectedRecord ? Math.max(selectedRecord.totalPoisha - selectedPaid, 0) : 0;
  const adminRecordTotals = useMemo(() => finance.feeRecords.reduce((acc, record) => {
    const paid = getRecordPaidPoisha(record.id, finance.feePayments);
    acc.assigned += record.totalPoisha;
    acc.paid += paid;
    acc.due += Math.max(record.totalPoisha - paid, 0);
    return acc;
  }, { assigned: 0, paid: 0, due: 0 }), [finance.feeRecords, finance.feePayments]);
  const filteredTransactions = finance.accountTransactions.filter((entry) => entry.date >= reportFrom && entry.date <= reportTo);
  const filteredFeePayments = finance.feePayments.filter((payment) => !payment.voidedAt && payment.paidAt >= reportFrom && payment.paidAt <= reportTo);
  const totalIncome = filteredTransactions.filter((entry) => entry.type === 'income').reduce((sum, entry) => sum + entry.amountPoisha, 0) + filteredFeePayments.reduce((sum, payment) => sum + payment.amountPoisha, 0);
  const totalExpense = filteredTransactions.filter((entry) => entry.type === 'expense').reduce((sum, entry) => sum + entry.amountPoisha, 0);
  const monthCollected = finance.feePayments.filter((payment) => payment.paidAt.slice(0, 7) === monthNow() && !payment.voidedAt).reduce((sum, payment) => sum + payment.amountPoisha, 0);

  const money = (amount: number) => formatPoisha(amount, language);
  const label = (bnText: string, enText: string) => bn ? bnText : enText;
  const inputClass = 'w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm';
  const buttonClass = 'inline-flex items-center justify-center gap-2 rounded-lg bg-[#0F6E52] px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0B5640] disabled:cursor-not-allowed disabled:opacity-50';
  const panelClass = 'rounded-xl border border-[#E2E7E1] bg-white p-4 sm:p-5';

  function commit(update: (next: FinanceState) => FinanceState) {
    updateFinance((current) => update(current));
  }

  function createMonthlyRecords() {
    const eligible = students.filter((student) => student.status === 'active');
    const existing = new Set(finance.feeRecords.map((record) => `${record.studentId}:${month}`));
    const additions = eligible.filter((student) => !existing.has(`${student.id}:${month}`)).map((student) => {
      const applicableRules = finance.feeRules.filter((rule) => {
        const category = finance.feeCategories.find((item) => item.id === rule.categoryId && item.active);
        return rule.active && rule.branchId === student.branchId && rule.isResidential === student.isResidential && (!rule.classId || rule.classId === student.classId) && rule.effectiveFrom.slice(0, 7) <= month && category !== undefined && (category.kind !== 'residential' || student.isResidential);
      }).reduce<typeof finance.feeRules>((chosen, rule) => {
        const index = chosen.findIndex((item) => item.categoryId === rule.categoryId);
        if (index < 0) return [...chosen, rule];
        const previous = chosen[index];
        if ((rule.classId ? 1 : 0) > (previous.classId ? 1 : 0) || (rule.classId === previous.classId && rule.effectiveFrom > previous.effectiveFrom)) {
          return chosen.map((item) => item.id === previous.id ? rule : item);
        }
        return chosen;
      }, []);
      const items = applicableRules.map((rule) => {
        const category = finance.feeCategories.find((item) => item.id === rule.categoryId && item.active);
        return category ? { categoryId: category.id, label: category.name, amountPoisha: rule.amountPoisha } : null;
      }).filter((item): item is NonNullable<typeof item> => item !== null);
      const adjustment = finance.studentFeeAdjustments.filter((item) => item.active && item.studentId === student.id && item.effectiveFrom.slice(0, 7) <= month && (!item.effectiveTo || item.effectiveTo.slice(0, 7) >= month)).reduce((sum, item) => sum + (item.kind === 'additional' ? item.amountPoisha : -item.amountPoisha), 0);
      const fees = items.reduce((sum, item) => sum + item.amountPoisha, 0);
      const total = Math.max(0, fees + adjustment);
      return {
        id: `fee-${student.id}-${month}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        studentId: student.id, month, branchId: student.branchId, classId: student.classId,
        isResidential: student.isResidential, items, adjustmentPoisha: adjustment, totalPoisha: total,
        createdAt: today(), status: 'unpaid' as const,
        auditHistory: [{ at: new Date().toISOString(), action: 'Monthly fee record generated', amountPoisha: total }],
      };
    });
    if (additions.length === 0) { setNotice(label('এই মাসের জন্য নতুন ফি রেকর্ড নেই।', 'No new fee records for this month.')); return; }
    commit((state) => ({ ...state, feeRecords: [...additions, ...state.feeRecords] }));
    setNotice(label(`${formatNum(additions.length, language)}টি ফি রেকর্ড তৈরি হয়েছে।`, `${additions.length} fee records generated.`));
  }

  function addFeeCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = feeName.trim();
    if (!name) return;
    commit((state) => ({ ...state, feeCategories: [...state.feeCategories, { id: `fc-${Date.now()}`, name: { bn: name, en: name }, kind: feeKind, active: true }] }));
    setFeeName('');
  }

  function addRule(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPoisha = parseMoneyToPoisha(ruleAmount);
    if (!ruleCategoryId || !ruleBranchId || amountPoisha === null) return;
    commit((state) => ({ ...state, feeRules: [...state.feeRules, { id: `fr-${Date.now()}`, categoryId: ruleCategoryId, branchId: ruleBranchId, ...(ruleClassId ? { classId: ruleClassId } : {}), isResidential: ruleResidential, amountPoisha, effectiveFrom: ruleEffective, active: true }] }));
    setRuleAmount('');
  }

  function editRuleAmount(ruleId: string) {
    const rule = finance.feeRules.find((item) => item.id === ruleId);
    if (!rule) return;
    const entered = window.prompt(label('নতুন নির্ধারিত ফি (৳)', 'New configured fee (৳)'), (rule.amountPoisha / 100).toFixed(2));
    if (entered === null) return;
    const amountPoisha = parseMoneyToPoisha(entered);
    if (amountPoisha === null) { setNotice(label('সঠিক টাকার অংক লিখুন।', 'Enter a valid amount.')); return; }
    commit((state) => ({ ...state, feeRules: state.feeRules.map((item) => item.id === ruleId ? { ...item, amountPoisha } : item) }));
  }

  function editFeeRecord(recordId: string) {
    const record = finance.feeRecords.find((item) => item.id === recordId);
    if (!record) return;
    const entered = window.prompt(label('সংশোধিত মোট ফি (৳)', 'Revised total fee (৳)'), (record.totalPoisha / 100).toFixed(2));
    if (entered === null) return;
    const totalPoisha = parseMoneyToPoisha(entered);
    if (totalPoisha === null) { setNotice(label('সঠিক টাকার অংক লিখুন।', 'Enter a valid amount.')); return; }
    const reason = window.prompt(label('সংশোধনের কারণ', 'Reason for correction'));
    if (!reason?.trim()) return;
    const timestamp = new Date().toISOString();
    const paid = getRecordPaidPoisha(recordId, finance.feePayments);
    commit((state) => ({ ...state, feeRecords: state.feeRecords.map((item) => item.id === recordId ? { ...item, totalPoisha, adjustmentNote: reason.trim(), status: getFeeRecordStatus({ ...item, totalPoisha }, paid, today()), auditHistory: [...item.auditHistory, { at: timestamp, action: `Fee total adjusted: ${reason.trim()}`, amountPoisha: totalPoisha - item.totalPoisha }] } : item) }));
  }

  function addStudentAdjustment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPoisha = parseMoneyToPoisha(adjustAmount);
    const reason = adjustReason.trim();
    if (!adjustStudentId || amountPoisha === null || !reason) return;
    const entry: StudentFeeAdjustment = { id: `fa-${Date.now()}`, studentId: adjustStudentId, amountPoisha, kind: adjustKind, reason, effectiveFrom: month, active: true, auditHistory: [{ at: new Date().toISOString(), action: 'Student fee adjustment created', amountPoisha }] };
    commit((state) => ({ ...state, studentFeeAdjustments: [entry, ...state.studentFeeAdjustments] }));
    setAdjustAmount(''); setAdjustReason('');
  }

  function collectPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPoisha = parseMoneyToPoisha(collectionAmount);
    if (!selectedRecord || amountPoisha === null || amountPoisha <= 0 || amountPoisha > selectedDue) return;
    const timestamp = new Date();
    const stamp = timestamp.toISOString().replace(/[-:TZ.]/g, '').slice(0, 14);
    const payment: FeePayment = {
      id: `pay-${timestamp.getTime()}`, receiptNo: `DS-${stamp}-${globalThis.crypto.randomUUID().slice(0, 8).toUpperCase()}`,
      feeRecordId: selectedRecord.id, studentId: selectedRecord.studentId, paidAt: paymentDate,
      amountPoisha, method: paymentMethod, ...(paymentReference.trim() ? { reference: paymentReference.trim() } : {}),
      ...(paymentRemarks.trim() ? { remarks: paymentRemarks.trim() } : {}),
      auditHistory: [{ at: timestamp.toISOString(), action: 'Payment received', amountPoisha }],
    };
    const nextPaid = selectedPaid + amountPoisha;
    commit((state) => ({ ...state, feePayments: [payment, ...state.feePayments], feeRecords: state.feeRecords.map((record) => record.id === selectedRecord.id ? { ...record, status: getFeeRecordStatus(record, nextPaid, today()), auditHistory: [...record.auditHistory, { at: timestamp.toISOString(), action: `Payment collected (${payment.receiptNo})`, amountPoisha }] } : record) }));
    setSelectedReceipt(payment); setCollectionAmount(''); setPaymentReference(''); setPaymentRemarks('');
    setNotice(label('পেমেন্ট গ্রহণ করা হয়েছে।', 'Payment recorded.'));
  }

  function voidPayment(payment: FeePayment) {
    const reason = window.prompt(label('সংশোধনের কারণ লিখুন', 'Enter the correction reason'));
    if (!reason?.trim()) return;
    const timestamp = new Date().toISOString();
    commit((state) => ({
      ...state,
      feePayments: state.feePayments.map((entry) => entry.id === payment.id ? { ...entry, voidedAt: timestamp, voidReason: reason.trim(), auditHistory: [...entry.auditHistory, { at: timestamp, action: `Voided by admin: ${reason.trim()}`, amountPoisha: -entry.amountPoisha }] } : entry),
      feeRecords: state.feeRecords.map((record) => record.id === payment.feeRecordId ? { ...record, status: getFeeRecordStatus(record, getRecordPaidPoisha(record.id, state.feePayments.map((entry) => entry.id === payment.id ? { ...entry, voidedAt: timestamp } : entry)), today()), auditHistory: [...record.auditHistory, { at: timestamp, action: `Payment ${payment.receiptNo} voided: ${reason.trim()}`, amountPoisha: -payment.amountPoisha }] } : record),
    }));
  }

  function addAccountCategory(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = accountCategoryName.trim(); if (!name) return;
    commit((state) => ({ ...state, accountCategories: [...state.accountCategories, { id: `ac-${Date.now()}`, name: { bn: name, en: name }, type: accountType, active: true }] }));
    setAccountCategoryName('');
  }

  function addAccountEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const amountPoisha = parseMoneyToPoisha(accountAmount);
    const description = accountDescription.trim();
    if (!accountCategory || amountPoisha === null || amountPoisha <= 0 || !description) return;
    const category = finance.accountCategories.find((item) => item.id === accountCategory);
    if (!category || category.type !== accountType) return;
    commit((state) => ({ ...state, accountTransactions: [{ id: `txn-${Date.now()}`, categoryId: accountCategory, type: accountType, date: accountDate, amountPoisha, description, method: accountMethod }, ...state.accountTransactions] }));
    setAccountAmount(''); setAccountDescription('');
  }

  function printPage() { window.print(); }

  const tabs: { id: Section; title: string }[] = isAdmin
    ? [{ id: 'fees', title: label('শিক্ষার্থী ফি', 'Student Fees') }, { id: 'configuration', title: label('ফি নির্ধারণ', 'Fee Setup') }, { id: 'accounts', title: label('আয়-ব্যয়', 'Accounts') }]
    : [{ id: 'fees', title: label('আমার সন্তানের ফি', "Children's Fees") }];

  if (previewRole === 'teacher') return <div className={panelClass}><h1 className="text-lg font-bold">{label('প্রবেশাধিকার নেই', 'Access unavailable')}</h1><p className="mt-2 text-sm text-[#55665F]">{label('ফি ও হিসাবের তথ্য এই ভূমিকায় দেখা যায় না।', 'Fee and accounts information is not available for this role.')}</p></div>;

  return (
    <div className="space-y-5">
      <PageHeader title={label('ফি ও হিসাব ব্যবস্থাপনা', 'Fee & Accounts Management')} subtitle={isAdmin ? label('ফি নির্ধারণ, আদায়, রসিদ এবং আয়-ব্যয়ের হিসাব পরিচালনা করুন।', 'Configure fees, collect payments, issue receipts, and manage accounts.') : label('শুধু আপনার সঙ্গে সংযুক্ত সন্তানের ফি ও রসিদ দেখুন।', 'Read-only fee records and receipts for your linked children.')} actions={isAdmin ? <button type="button" onClick={printPage} className="no-print inline-flex items-center gap-2 rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 text-sm font-semibold"><Printer className="h-4 w-4" />{label('রিপোর্ট প্রিন্ট', 'Print report')}</button> : null} />
      {notice && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">{notice}</p>}
      {isAdmin && <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          { title: label('মোট নির্ধারিত ফি', 'Assigned fees'), value: money(adminRecordTotals.assigned), Icon: BookOpenCheck },
          { title: label('মোট আদায়', 'Total collected'), value: money(adminRecordTotals.paid), Icon: CircleDollarSign },
          { title: label('মোট বকেয়া', 'Total due'), value: money(adminRecordTotals.due), Icon: Wallet },
          { title: label('চলতি মাসের আদায়', 'This month collected'), value: money(monthCollected), Icon: ArrowDownToLine },
        ].map(({ title, value, Icon }) => <div key={title} className={`${panelClass} p-3 sm:p-4`}><div className="flex items-center gap-2 text-xs text-[#55665F]"><Icon className="h-4 w-4 text-[#0F6E52]" />{title}</div><p className="mt-2 text-lg font-bold text-[#16211D]">{value}</p></div>)}
      </section>}
      <div className="no-print flex flex-wrap gap-2 border-b border-[#D4DDD5] pb-2">{tabs.map((item) => <button key={item.id} type="button" onClick={() => setSection(item.id)} className={`rounded-lg px-3 py-2 text-sm font-semibold ${section === item.id ? 'bg-[#0F6E52] text-white' : 'bg-white text-[#3D5149] hover:bg-[#EAF2ED]'}`}>{item.title}</button>)}</div>

      {section === 'configuration' && isAdmin && <div className="grid gap-4 xl:grid-cols-2">
        <section className={panelClass}><h2 className="font-bold">{label('ফি ক্যাটাগরি যোগ করুন', 'Add fee category')}</h2><form onSubmit={addFeeCategory} className="mt-3 flex flex-col gap-2 sm:flex-row"><input className={inputClass} value={feeName} onChange={(e) => setFeeName(e.target.value)} placeholder={label('ক্যাটাগরির নাম', 'Category name')} required /><select className={inputClass} value={feeKind} onChange={(e) => setFeeKind(e.target.value as FeeCategoryKind)}><option value="monthly">{label('মাসিক বেতন', 'Monthly tuition')}</option><option value="admission">{label('ভর্তি ফি', 'Admission')}</option><option value="exam">{label('পরীক্ষা ফি', 'Exam')}</option><option value="residential">{label('আবাসিক ফি', 'Residential')}</option><option value="other">{label('অন্যান্য', 'Other')}</option></select><button className={buttonClass}><Plus className="h-4 w-4" />{label('যোগ', 'Add')}</button></form><div className="mt-4 space-y-2">{finance.feeCategories.map((category) => <div key={category.id} className="flex items-center justify-between rounded-lg bg-[#F7F8F6] px-3 py-2 text-sm"><span>{pickText(category.name, language)}</span><button type="button" className="mr-3 text-xs font-semibold text-[#0F6E52]" onClick={() => { const name = window.prompt(label('ক্যাটাগরির নাম', 'Category name'), pickText(category.name, language)); if (name?.trim()) commit((state) => ({ ...state, feeCategories: state.feeCategories.map((item) => item.id === category.id ? { ...item, name: { bn: name.trim(), en: name.trim() } } : item) })); }}>{label('সম্পাদনা', 'Edit')}</button><button type="button" className="text-xs font-semibold text-rose-700" onClick={() => commit((state) => ({ ...state, feeCategories: state.feeCategories.map((item) => item.id === category.id ? { ...item, active: !item.active } : item) }))}>{category.active ? label('বন্ধ করুন', 'Deactivate') : label('চালু করুন', 'Activate')}</button></div>)}</div></section>
        <section className={panelClass}><h2 className="font-bold">{label('শাখা/শ্রেণি অনুযায়ী ফি নির্ধারণ', 'Set fees by branch and class')}</h2><form onSubmit={addRule} className="mt-3 grid gap-2 sm:grid-cols-2"><select className={inputClass} value={ruleCategoryId} onChange={(e) => setRuleCategoryId(e.target.value)} required><option value="">{label('ফি ক্যাটাগরি', 'Fee category')}</option>{finance.feeCategories.filter((item) => item.active).map((item) => <option key={item.id} value={item.id}>{pickText(item.name, language)}</option>)}</select><select className={inputClass} value={ruleBranchId} onChange={(e) => { setRuleBranchId(e.target.value); setRuleClassId(''); }} required><option value="">{label('শাখা', 'Branch')}</option>{branches.map((item) => <option key={item.id} value={item.id}>{pickText(item.name, language)}</option>)}</select><select className={inputClass} value={ruleClassId} onChange={(e) => setRuleClassId(e.target.value)}><option value="">{label('সব শ্রেণি', 'All classes')}</option>{classes.filter((item) => item.branchId === ruleBranchId).map((item) => <option key={item.id} value={item.id}>{pickText(item.name, language)}</option>)}</select><select className={inputClass} value={ruleResidential ? 'residential' : 'non_residential'} onChange={(e) => setRuleResidential(e.target.value === 'residential')}><option value="residential">{label('আবাসিক', 'Residential')}</option><option value="non_residential">{label('অনাবাসিক', 'Non-residential')}</option></select><label className="text-xs text-[#55665F]">{label('পরিমাণ (৳)', 'Amount (৳)')}<input className={inputClass} inputMode="decimal" value={ruleAmount} onChange={(e) => setRuleAmount(e.target.value)} placeholder="0.00" required /></label><label className="text-xs text-[#55665F]">{label('কার্যকর তারিখ', 'Effective from')}<input type="date" className={inputClass} value={ruleEffective} onChange={(e) => setRuleEffective(e.target.value)} required /></label><button className={`${buttonClass} sm:col-span-2`}><Plus className="h-4 w-4" />{label('ফি নিয়ম যোগ করুন', 'Add fee rule')}</button></form><div className="mt-4 space-y-2">{finance.feeRules.map((rule) => <div key={rule.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-[#F7F8F6] px-3 py-2 text-sm"><span>{pickText(finance.feeCategories.find((item) => item.id === rule.categoryId)?.name ?? { bn: 'অজানা ফি', en: 'Unknown fee' }, language)} · {pickText(branches.find((item) => item.id === rule.branchId)?.name ?? { bn: '', en: '' }, language)} · {rule.isResidential ? label('আবাসিক', 'Residential') : label('অনাবাসিক', 'Non-residential')} · {money(rule.amountPoisha)} · {formatDateLocalized(rule.effectiveFrom, language)}</span><div className="flex gap-3"><button type="button" className="text-xs font-semibold text-[#0F6E52]" onClick={() => editRuleAmount(rule.id)}>{label('সম্পাদনা', 'Edit')}</button><button type="button" className="text-xs font-semibold text-rose-700" onClick={() => commit((state) => ({ ...state, feeRules: state.feeRules.map((item) => item.id === rule.id ? { ...item, active: !item.active } : item) }))}>{rule.active ? label('বন্ধ', 'Off') : label('চালু', 'On')}</button></div></div>)}</div></section>
        <section className={`${panelClass} xl:col-span-2`}><h2 className="font-bold">{label('শিক্ষার্থীভিত্তিক ছাড় / বৃত্তি / মওকুফ', 'Student discount, scholarship, or waiver')}</h2><form onSubmit={addStudentAdjustment} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5"><select className={inputClass} value={adjustStudentId} onChange={(e) => setAdjustStudentId(e.target.value)} required><option value="">{label('শিক্ষার্থী', 'Student')}</option>{students.filter((item) => item.status === 'active').map((item) => <option key={item.id} value={item.id}>{pickText(item.name, language)}</option>)}</select><select className={inputClass} value={adjustKind} onChange={(e) => setAdjustKind(e.target.value as StudentFeeAdjustment['kind'])}><option value="discount">{label('ছাড়', 'Discount')}</option><option value="scholarship">{label('বৃত্তি', 'Scholarship')}</option><option value="waiver">{label('মওকুফ', 'Waiver')}</option><option value="additional">{label('অতিরিক্ত ফি', 'Additional fee')}</option></select><input className={inputClass} inputMode="decimal" value={adjustAmount} onChange={(e) => setAdjustAmount(e.target.value)} placeholder={label('পরিমাণ (৳)', 'Amount (৳)')} required /><input className={inputClass} value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder={label('কারণ', 'Reason')} required /><button className={buttonClass}><Plus className="h-4 w-4" />{label('সংরক্ষণ', 'Save')}</button></form><div className="mt-4 space-y-2">{finance.studentFeeAdjustments.map((item) => <div key={item.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-[#F7F8F6] px-3 py-2 text-sm"><span>{pickText(students.find((student) => student.id === item.studentId)?.name ?? { bn: '', en: '' }, language)} · {item.kind} · {money(item.amountPoisha)} · {item.reason}</span><button className="text-xs font-semibold text-rose-700" type="button" onClick={() => commit((state) => ({ ...state, studentFeeAdjustments: state.studentFeeAdjustments.map((adj) => adj.id === item.id ? { ...adj, active: !adj.active, auditHistory: [...adj.auditHistory, { at: new Date().toISOString(), action: adj.active ? 'Adjustment deactivated' : 'Adjustment reactivated', amountPoisha: adj.amountPoisha }] } : adj) }))}>{item.active ? label('বন্ধ করুন', 'Deactivate') : label('চালু করুন', 'Activate')}</button></div>)}</div></section>
      </div>}

      {section === 'fees' && <div className="space-y-4">
        <section className={panelClass}><div className="flex flex-wrap items-end justify-between gap-3"><label className="text-xs font-semibold text-[#55665F]">{label('ফি মাস', 'Fee month')}<input type="month" className={`${inputClass} mt-1`} value={month} onChange={(e) => setMonth(e.target.value)} /></label>{isAdmin && <button type="button" className={buttonClass} onClick={createMonthlyRecords}><Plus className="h-4 w-4" />{label('এই মাসের ফি তৈরি করুন', 'Generate this month')}</button>}</div><p className="mt-2 text-xs text-[#66766F]">{label('রেকর্ডে ফি নিয়ম, শিক্ষার্থীর আবাসিক অবস্থা ও ছাড়ের snapshot রাখা হয়; পরবর্তী পরিবর্তন আগের payment বা fee record বদলায় না।', 'Generated records snapshot the applicable fees, residential status, and adjustments; later changes do not rewrite prior records or payments.')}</p></section>
        <section className={`${panelClass} overflow-x-auto`}><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-[#66766F]"><th className="pb-2">{label('শিক্ষার্থী', 'Student')}</th><th>{label('মাস', 'Month')}</th><th>{label('আবাসিক ধরন', 'Residence')}</th><th>{label('নির্ধারিত', 'Assigned')}</th><th>{label('আদায়', 'Paid')}</th><th>{label('বকেয়া', 'Due')}</th><th>{label('অবস্থা', 'Status')}</th>{isAdmin && <th>{label('আদায়', 'Collect')}</th>}</tr></thead><tbody>{monthRecords.map((record) => { const student = students.find((item) => item.id === record.studentId); const paid = getRecordPaidPoisha(record.id, finance.feePayments); const due = Math.max(record.totalPoisha - paid, 0); const status = getFeeRecordStatus(record, paid, today()); return <tr key={record.id} className="border-b border-[#EEF1ED]"><td className="py-3 font-semibold">{pickText(student?.name ?? { bn: '', en: '' }, language)}</td><td>{record.month}</td><td>{record.isResidential ? label('আবাসিক', 'Residential') : label('অনাবাসিক', 'Non-residential')}</td><td>{money(record.totalPoisha)}</td><td>{money(paid)}</td><td>{money(due)}</td><td><span className={`rounded-full px-2 py-1 text-xs font-semibold ${status === 'paid' ? 'bg-emerald-50 text-emerald-700' : status === 'partial' ? 'bg-amber-50 text-amber-700' : status === 'overdue' ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-700'}`}>{status === 'paid' ? label('পরিশোধিত', 'Paid') : status === 'partial' ? label('আংশিক', 'Partial') : status === 'overdue' ? label('বকেয়া', 'Overdue') : label('অপরিশোধিত', 'Unpaid')}</span></td>{isAdmin && <td><button type="button" onClick={() => editFeeRecord(record.id)} className="mr-2 text-xs font-semibold text-[#0F6E52]">{label('সংশোধন', 'Edit')}</button><button type="button" disabled={due <= 0} onClick={() => { setCollectionId(record.id); setCollectionAmount((due / 100).toFixed(2)); }} className="text-xs font-bold text-[#0F6E52] disabled:text-slate-400">{label('টাকা নিন', 'Collect')}</button></td>}</tr>; })}</tbody></table>{monthRecords.length === 0 && <p className="py-8 text-center text-sm text-[#66766F]">{label('এই মাসের ফি রেকর্ড পাওয়া যায়নি।', 'No fee records found for this month.')}</p>}</section>
        {isAdmin && selectedRecord && <section className={`${panelClass} no-print`}><div className="flex items-center justify-between gap-2"><h2 className="font-bold">{label('পেমেন্ট গ্রহণ', 'Collect payment')} · {pickText(students.find((item) => item.id === selectedRecord.studentId)?.name ?? { bn: '', en: '' }, language)}</h2><button type="button" onClick={() => setCollectionId('')} className="text-sm text-[#55665F]">×</button></div><p className="mt-1 text-sm text-[#55665F]">{label('বাকি', 'Remaining')}: {money(selectedDue)}</p><form onSubmit={collectPayment} className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4"><input className={inputClass} inputMode="decimal" value={collectionAmount} onChange={(e) => setCollectionAmount(e.target.value)} placeholder={label('পরিমাণ (৳)', 'Amount (৳)')} required /><input type="date" className={inputClass} value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} required /><select className={inputClass} value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}><option value="cash">{label('নগদ', 'Cash')}</option><option value="bank">{label('ব্যাংক', 'Bank')}</option><option value="mobile_banking">{label('মোবাইল ব্যাংকিং', 'Mobile banking')}</option><option value="other">{label('অন্যান্য', 'Other')}</option></select><input className={inputClass} value={paymentReference} onChange={(e) => setPaymentReference(e.target.value)} placeholder={label('রেফারেন্স (ঐচ্ছিক)', 'Reference (optional)')} /><input className={`${inputClass} sm:col-span-2`} value={paymentRemarks} onChange={(e) => setPaymentRemarks(e.target.value)} placeholder={label('মন্তব্য (ঐচ্ছিক)', 'Remarks (optional)')} /><button className={`${buttonClass} sm:col-span-2`}>{label('পেমেন্ট সংরক্ষণ ও রসিদ', 'Save payment and receipt')}</button></form></section>}
        <section className={`${panelClass} overflow-x-auto`}><h2 className="mb-3 flex items-center gap-2 font-bold"><ReceiptText className="h-4 w-4 text-[#0F6E52]" />{label('পেমেন্ট ইতিহাস ও রসিদ', 'Payment history and receipts')}</h2><table className="w-full min-w-[720px] text-left text-sm"><thead><tr className="border-b text-xs text-[#66766F]"><th className="pb-2">{label('রসিদ নং', 'Receipt no.')}</th><th>{label('শিক্ষার্থী', 'Student')}</th><th>{label('তারিখ', 'Date')}</th><th>{label('পরিমাণ', 'Amount')}</th><th>{label('মাধ্যম', 'Method')}</th><th>{label('রসিদ', 'Receipt')}</th>{isAdmin && <th>{label('সংশোধন', 'Correct')}</th>}</tr></thead><tbody>{visiblePayments.map((payment) => <tr key={payment.id} className={`border-b border-[#EEF1ED] ${payment.voidedAt ? 'opacity-50 line-through' : ''}`}><td className="py-2">{payment.receiptNo}{payment.voidedAt ? ` · ${label('বাতিল', 'Voided')}` : ''}</td><td>{pickText(students.find((item) => item.id === payment.studentId)?.name ?? { bn: '', en: '' }, language)}</td><td>{formatDateLocalized(payment.paidAt, language)}</td><td>{money(payment.amountPoisha)}</td><td>{payment.method}</td><td><button type="button" onClick={() => setSelectedReceipt(payment)} className="font-semibold text-[#0F6E52]">{label('দেখুন / প্রিন্ট', 'View / print')}</button></td>{isAdmin && <td>{!payment.voidedAt && <button type="button" onClick={() => voidPayment(payment)} className="text-xs font-semibold text-rose-700">{label('বাতিল করে ঠিক করুন', 'Void / correct')}</button>}</td>}</tr>)}</tbody></table>{visiblePayments.length === 0 && <p className="py-5 text-sm text-[#66766F]">{label('কোনো পেমেন্ট নেই।', 'No payments recorded.')}</p>}</section>
      </div>}

      {section === 'accounts' && isAdmin && <div className="space-y-4"><section className={`${panelClass} grid gap-3 sm:grid-cols-3`}><label className="text-xs font-semibold">{label('শুরু', 'From')}<input className={`${inputClass} mt-1`} type="date" value={reportFrom} onChange={(e) => setReportFrom(e.target.value)} /></label><label className="text-xs font-semibold">{label('শেষ', 'To')}<input className={`${inputClass} mt-1`} type="date" value={reportTo} onChange={(e) => setReportTo(e.target.value)} /></label><div className="flex items-end gap-3 text-sm"><span>{label('আয়', 'Income')}: <b>{money(totalIncome)}</b></span><span>{label('ব্যয়', 'Expense')}: <b>{money(totalExpense)}</b></span><span>{label('ব্যালেন্স', 'Balance')}: <b>{money(totalIncome - totalExpense)}</b></span></div></section>
        <div className="grid gap-4 xl:grid-cols-2"><section className={panelClass}><h2 className="font-bold">{label('আয় / ব্যয়ের ক্যাটাগরি', 'Income / expense categories')}</h2><form onSubmit={addAccountCategory} className="mt-3 flex flex-col gap-2 sm:flex-row"><select className={inputClass} value={accountType} onChange={(e) => { setAccountType(e.target.value as AccountEntryType); setAccountCategory(''); }}><option value="income">{label('আয়', 'Income')}</option><option value="expense">{label('ব্যয়', 'Expense')}</option></select><input className={inputClass} value={accountCategoryName} onChange={(e) => setAccountCategoryName(e.target.value)} placeholder={label('ক্যাটাগরির নাম', 'Category name')} required /><button className={buttonClass}><Plus className="h-4 w-4" />{label('যোগ', 'Add')}</button></form><ul className="mt-3 space-y-1 text-sm">{finance.accountCategories.map((item) => <li key={item.id} className="flex justify-between rounded bg-[#F7F8F6] px-3 py-2">{pickText(item.name, language)} · {item.type}<button type="button" className="mr-2 text-[#0F6E52]" onClick={() => { const name = window.prompt(label('ক্যাটাগরি সম্পাদনা', 'Edit category'), pickText(item.name, language)); if (name?.trim()) commit((state) => ({ ...state, accountCategories: state.accountCategories.map((cat) => cat.id === item.id ? { ...cat, name: { bn: name.trim(), en: name.trim() } } : cat) })); }}>{label('সম্পাদনা', 'Edit')}</button><button type="button" className="text-rose-700" onClick={() => commit((state) => ({ ...state, accountCategories: state.accountCategories.map((cat) => cat.id === item.id ? { ...cat, active: !cat.active } : cat) }))}>{item.active ? label('বন্ধ', 'Off') : label('চালু', 'On')}</button></li>)}</ul></section>
        <section className={panelClass}><h2 className="font-bold">{label('লেনদেন যোগ করুন', 'Add transaction')}</h2><form onSubmit={addAccountEntry} className="mt-3 grid gap-2 sm:grid-cols-2"><select className={inputClass} value={accountType} onChange={(e) => { setAccountType(e.target.value as AccountEntryType); setAccountCategory(''); }}><option value="income">{label('আয়', 'Income')}</option><option value="expense">{label('ব্যয়', 'Expense')}</option></select><select className={inputClass} value={accountCategory} onChange={(e) => setAccountCategory(e.target.value)} required><option value="">{label('ক্যাটাগরি নির্বাচন', 'Select category')}</option>{finance.accountCategories.filter((item) => item.active && item.type === accountType).map((item) => <option key={item.id} value={item.id}>{pickText(item.name, language)}</option>)}</select><input type="date" className={inputClass} value={accountDate} onChange={(e) => setAccountDate(e.target.value)} /><input inputMode="decimal" className={inputClass} value={accountAmount} onChange={(e) => setAccountAmount(e.target.value)} placeholder={label('পরিমাণ (৳)', 'Amount (৳)')} required /><select className={inputClass} value={accountMethod} onChange={(e) => setAccountMethod(e.target.value as PaymentMethod)}><option value="cash">{label('নগদ', 'Cash')}</option><option value="bank">{label('ব্যাংক', 'Bank')}</option><option value="mobile_banking">{label('মোবাইল ব্যাংকিং', 'Mobile banking')}</option><option value="other">{label('অন্যান্য', 'Other')}</option></select><input className="sm:col-span-2 rounded-lg border border-[#D4DDD5] px-3 py-2 text-sm" value={accountDescription} onChange={(e) => setAccountDescription(e.target.value)} placeholder={label('বিবরণ', 'Description')} required /><button className={`${buttonClass} sm:col-span-2`}>{label('লেনদেন সংরক্ষণ', 'Save transaction')}</button></form></section></div>
        <section className={`${panelClass} overflow-x-auto`}><div className="mb-3 flex items-center justify-between"><h2 className="font-bold">{label('আর্থিক প্রতিবেদন', 'Financial report')}</h2><button type="button" onClick={printPage} className="no-print inline-flex items-center gap-1 text-sm font-semibold text-[#0F6E52]"><Printer className="h-4 w-4" />{label('প্রিন্ট', 'Print')}</button></div><table className="w-full min-w-[600px] text-left text-sm"><thead><tr className="border-b text-xs"><th className="pb-2">{label('তারিখ', 'Date')}</th><th>{label('ধরন', 'Type')}</th><th>{label('ক্যাটাগরি', 'Category')}</th><th>{label('বিবরণ', 'Description')}</th><th>{label('পরিমাণ', 'Amount')}</th></tr></thead><tbody>{filteredFeePayments.map((payment) => <tr key={payment.id} className="border-b border-[#EEF1ED]"><td className="py-2">{formatDateLocalized(payment.paidAt, language)}</td><td>{label('আয়', 'Income')}</td><td>{label('শিক্ষার্থী ফি', 'Student fee collection')}</td><td>{payment.receiptNo} · {pickText(students.find((item) => item.id === payment.studentId)?.name ?? { bn: '', en: '' }, language)}</td><td>{money(payment.amountPoisha)}</td></tr>)}{filteredTransactions.map((entry) => <tr key={entry.id} className="border-b border-[#EEF1ED]"><td className="py-2">{formatDateLocalized(entry.date, language)}</td><td>{entry.type}</td><td>{pickText(finance.accountCategories.find((item) => item.id === entry.categoryId)?.name ?? { bn: '', en: '' }, language)}</td><td>{entry.description}</td><td>{money(entry.amountPoisha)}</td></tr>)}</tbody></table></section></div>}

      {selectedReceipt && <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true"><div className="receipt-print-area w-full max-w-lg rounded-xl bg-white p-6 shadow-xl"><div className="mb-4 flex justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-[#0F6E52]">Darus Sunnah MMS</p><h2 className="mt-1 text-xl font-bold">{label('পেমেন্ট রসিদ', 'Payment receipt')}</h2></div><button type="button" className="no-print text-2xl text-[#66766F]" onClick={() => setSelectedReceipt(null)}>×</button></div><dl className="space-y-2 border-y border-dashed py-4 text-sm"><div className="flex justify-between"><dt>{label('রসিদ নম্বর', 'Receipt number')}</dt><dd className="font-bold">{selectedReceipt.receiptNo}</dd></div><div className="flex justify-between"><dt>{label('শিক্ষার্থী', 'Student')}</dt><dd>{pickText(students.find((item) => item.id === selectedReceipt.studentId)?.name ?? { bn: '', en: '' }, language)}</dd></div><div className="flex justify-between"><dt>{label('ফি মাস', 'Fee month')}</dt><dd>{finance.feeRecords.find((record) => record.id === selectedReceipt.feeRecordId)?.month}</dd></div><div className="flex justify-between"><dt>{label('তারিখ', 'Date')}</dt><dd>{formatDateLocalized(selectedReceipt.paidAt, language)}</dd></div><div className="flex justify-between"><dt>{label('পেমেন্ট মাধ্যম', 'Payment method')}</dt><dd>{selectedReceipt.method}</dd></div>{selectedReceipt.reference && <div className="flex justify-between"><dt>{label('রেফারেন্স', 'Reference')}</dt><dd>{selectedReceipt.reference}</dd></div>}</dl><p className="mt-4 flex justify-between text-lg font-bold"><span>{label('পরিশোধিত', 'Amount paid')}</span><span>{money(selectedReceipt.amountPoisha)}</span></p><p className="mt-5 text-center text-xs text-[#66766F]">{label('এই রসিদটি সিস্টেমে সংরক্ষিত পেমেন্টের প্রমাণ।', 'Receipt for the payment recorded in the system.')}</p><button type="button" onClick={printPage} className={`${buttonClass} no-print mt-4 w-full`}><Printer className="h-4 w-4" />{label('রসিদ প্রিন্ট / PDF', 'Print receipt / PDF')}</button></div></div>}
    </div>
  );
}
