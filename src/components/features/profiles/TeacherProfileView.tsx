'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  ArrowLeft,
  Banknote,
  BookOpen,
  Briefcase,
  Edit3,
  FileText,
  Mail,
  MapPin,
  Phone,
  PhoneCall,
  Printer,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateLocalized, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import {
  DocumentManagerPanel,
  PhotoUploadControl,
} from '@/components/ui/ProfileMediaControls';
import type { Teacher } from '@/types/domain';

export function TeacherProfileView() {
  const params = useParams<{ id: string }>();
  const teacherId = params?.id ?? '';

  const {
    language,
    previewRole,
    settings,
    teachers,
    branches,
    classes,
    updateTeacher,
    addTeacherDocument,
    removeTeacherDocument,
  } = useApp();

  const teacher = teachers.find((t) => t.id === teacherId);
  const isAdmin = previewRole === 'super_admin';

  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [employeeCode, setEmployeeCode] = useState('');
  const [designationBn, setDesignationBn] = useState('');
  const [departmentBn, setDepartmentBn] = useState('');
  const [fatherNameBn, setFatherNameBn] = useState('');
  const [motherNameBn, setMotherNameBn] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [nidNumber, setNidNumber] = useState('');
  const [bloodGroup, setBloodGroup] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [addressBn, setAddressBn] = useState('');
  const [qualificationBn, setQualificationBn] = useState('');
  const [experienceBn, setExperienceBn] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [assignedBranchIds, setAssignedBranchIds] = useState<string[]>([]);
  const [assignedClassIds, setAssignedClassIds] = useState<string[]>([]);
  const [subjectsText, setSubjectsText] = useState('');
  const [basicSalary, setBasicSalary] = useState(14000);
  const [allowance, setAllowance] = useState(1500);
  const [paymentMethodBn, setPaymentMethodBn] = useState('');
  const [emergencyNameBn, setEmergencyNameBn] = useState('');
  const [emergencyRelationBn, setEmergencyRelationBn] = useState('');
  const [emergencyPhone, setEmergencyPhone] = useState('');
  const [employmentStatus, setEmploymentStatus] =
    useState<Teacher['employmentStatus']>('active');

  if (!teacher) {
    return (
      <div className="space-y-4">
        <Link
          href="/teachers"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'শিক্ষক তালিকায় ফিরুন' : 'Back to Teachers'}</span>
        </Link>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-8 text-center">
          <p className="text-base font-bold text-[#16211D]">
            {language === 'bn' ? 'শিক্ষক খুঁজে পাওয়া যায়নি' : 'Teacher not found'}
          </p>
        </div>
      </div>
    );
  }

  if (previewRole === 'guardian') {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/guardian"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'অভিভাবক ড্যাশবোর্ডে ফিরুন' : 'Back to Guardian Dashboard'}</span>
        </Link>
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">
              {language === 'bn' ? 'প্রবেশাধিকার সীমিত' : 'Access Restricted'}
            </p>
            <p className="mt-1 text-xs">
              {language === 'bn'
                ? 'অভিভাবকগণ শুধুমাত্র নিজ নিজ সংযুক্ত সন্তানদের প্রোফাইল ও শিক্ষাতথ্য দেখতে পারবেন।'
                : 'Guardians can only access profiles and academic data of their linked children.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const assignedBranches = branches.filter((b) =>
    teacher.assignedBranchIds.includes(b.id)
  );
  const assignedClasses = classes.filter((c) =>
    teacher.assignedClassIds.includes(c.id)
  );

  const statusBadge = (st: Teacher['employmentStatus']) => {
    const map = {
      active: {
        cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        label: language === 'bn' ? 'সক্রিয় (Active)' : 'Active',
      },
      on_leave: {
        cls: 'bg-amber-50 text-amber-800 border-amber-200',
        label: language === 'bn' ? 'ছুটিতে (On Leave)' : 'On Leave',
      },
      inactive: {
        cls: 'bg-slate-100 text-slate-700 border-slate-200',
        label: language === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive',
      },
    } as const;
    const item = map[st];
    return (
      <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${item.cls}`}>
        {item.label}
      </span>
    );
  };

  const openEditModal = () => {
    setEditError(null);
    setNameBn(teacher.name.bn);
    setNameEn(teacher.name.en);
    setEmployeeCode(teacher.employeeCode);
    setDesignationBn(teacher.designation.bn);
    setDepartmentBn(teacher.department?.bn ?? '');
    setFatherNameBn(teacher.fatherName?.bn ?? '');
    setMotherNameBn(teacher.motherName?.bn ?? '');
    setDateOfBirth(teacher.dateOfBirth ?? '1990-01-01');
    setNidNumber(teacher.nidNumber ?? '');
    setBloodGroup(teacher.bloodGroup ?? '');
    setPhone(teacher.phone);
    setEmail(teacher.email);
    setAddressBn(teacher.address?.bn ?? '');
    setQualificationBn(teacher.qualification.bn);
    setExperienceBn(teacher.experience?.bn ?? '');
    setJoiningDate(teacher.joiningDate);
    setAssignedBranchIds(teacher.assignedBranchIds);
    setAssignedClassIds(teacher.assignedClassIds);
    setSubjectsText((teacher.assignedSubjects ?? []).map((s) => s.bn).join(', '));
    setBasicSalary(teacher.salaryInfo?.basicSalary ?? 14000);
    setAllowance(teacher.salaryInfo?.allowance ?? 1500);
    setPaymentMethodBn(teacher.salaryInfo?.paymentMethod.bn ?? 'ব্যাংক / ক্যাশ');
    setEmergencyNameBn(teacher.emergencyContact?.name.bn ?? '');
    setEmergencyRelationBn(teacher.emergencyContact?.relation.bn ?? '');
    setEmergencyPhone(teacher.emergencyContact?.phone ?? '');
    setEmploymentStatus(teacher.employmentStatus);
    setEditOpen(true);
  };

  const handleToggleBranch = (id: string) => {
    setAssignedBranchIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleToggleClass = (id: string) => {
    setAssignedClassIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !nameBn.trim() ||
      !employeeCode.trim() ||
      !designationBn.trim() ||
      !fatherNameBn.trim() ||
      !motherNameBn.trim() ||
      !dateOfBirth ||
      !phone.trim() ||
      !email.trim() ||
      !addressBn.trim() ||
      !qualificationBn.trim() ||
      !joiningDate ||
      !emergencyNameBn.trim() ||
      !emergencyPhone.trim()
    ) {
      setEditError(
        language === 'bn'
          ? 'প্রয়োজনীয় সকল তথ্য (নাম, কোড, পদবি, পিতা-মাতার নাম, জন্মতারিখ, মোবাইল, ইমেইল, ঠিকানা, যোগ্যতা, যোগদানের তারিখ ও জরুরি যোগাযোগ) পূরণ করা আবশ্যক।'
          : 'All required fields (Name, Code, Designation, Parents, DOB, Mobile, Email, Address, Qualification, Joining Date, and Emergency Contact) must be completed.'
      );
      return;
    }

    const parsedSubjects = subjectsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => ({ bn: s, en: s }));

    updateTeacher(teacher.id, {
      name: { bn: nameBn.trim(), en: nameEn.trim() || nameBn.trim() },
      employeeCode: employeeCode.trim(),
      designation: { bn: designationBn.trim(), en: designationBn.trim() },
      department: departmentBn.trim()
        ? { bn: departmentBn.trim(), en: departmentBn.trim() }
        : undefined,
      fatherName: { bn: fatherNameBn.trim(), en: fatherNameBn.trim() },
      motherName: { bn: motherNameBn.trim(), en: motherNameBn.trim() },
      dateOfBirth,
      nidNumber: nidNumber.trim() || undefined,
      bloodGroup: bloodGroup.trim() || undefined,
      phone: phone.trim(),
      email: email.trim(),
      address: { bn: addressBn.trim(), en: addressBn.trim() },
      qualification: { bn: qualificationBn.trim(), en: qualificationBn.trim() },
      experience: experienceBn.trim()
        ? { bn: experienceBn.trim(), en: experienceBn.trim() }
        : undefined,
      joiningDate,
      assignedBranchIds,
      assignedClassIds,
      assignedSubjects: parsedSubjects.length > 0 ? parsedSubjects : undefined,
      salaryInfo: {
        basicSalary: Number(basicSalary) || 0,
        allowance: Number(allowance) || 0,
        paymentMethod: {
          bn: paymentMethodBn.trim() || 'ক্যাশ',
          en: paymentMethodBn.trim() || 'Cash',
        },
      },
      emergencyContact: {
        name: { bn: emergencyNameBn.trim(), en: emergencyNameBn.trim() },
        relation: {
          bn: emergencyRelationBn.trim() || 'পরিবার',
          en: emergencyRelationBn.trim() || 'Family',
        },
        phone: emergencyPhone.trim(),
      },
      employmentStatus,
    });
    setEditOpen(false);
  };

  const totalSalary =
    (teacher.salaryInfo?.basicSalary ?? 0) + (teacher.salaryInfo?.allowance ?? 0);

  return (
    <div className="space-y-6">
      {/* Print-Only Letterhead */}
      <div className="hidden border-b-2 border-[#0F6E52] pb-3 text-center print:block">
        <h2 className="text-lg font-bold text-[#16211D]">{pickText(settings.name, language)}</h2>
        <p className="text-xs text-[#55665F]">
          {pickText(settings.address, language)} • {settings.phone}
        </p>
        <p className="mt-1 text-sm font-bold text-[#0F6E52]">
          {language === 'bn' ? 'শিক্ষকের পূর্ণাঙ্গ প্রোফাইল' : 'Official Teacher Profile'}
        </p>
      </div>

      <div className="no-print">
        <Link
          href="/teachers"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{language === 'bn' ? 'শিক্ষক তালিকায় ফিরুন' : 'Back to Teachers'}</span>
        </Link>
      </div>

      <PageHeader
        title={pickText(teacher.name, language)}
        subtitle={`${teacher.employeeCode} • ${pickText(teacher.designation, language)}`}
        actions={
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3.5 py-2 text-xs font-semibold text-[#16211D] hover:bg-slate-50"
            >
              <Printer className="h-4 w-4 text-[#0F6E52]" />
              <span>{language === 'bn' ? 'প্রিন্ট প্রোফাইল' : 'Print Profile'}</span>
            </button>
            {isAdmin ? (
              <>
                <button
                  type="button"
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F6E52] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0B5640]"
                >
                  <Edit3 className="h-4 w-4" />
                  <span>{language === 'bn' ? 'প্রোফাইল সম্পাদনা' : 'Edit Profile'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateTeacher(teacher.id, {
                      employmentStatus:
                        teacher.employmentStatus === 'active' ? 'inactive' : 'active',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  <span>
                    {teacher.employmentStatus === 'active'
                      ? language === 'bn'
                        ? 'নিষ্ক্রিয় করুন'
                        : 'Set Inactive'
                      : language === 'bn'
                        ? 'সক্রিয় করুন'
                        : 'Set Active'}
                  </span>
                </button>
              </>
            ) : null}
          </div>
        }
      />

      {/* Top Header Card */}
      <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <PhotoUploadControl
            photoUrl={teacher.photoUrl}
            initials={teacher.avatarInitials}
            avatarColor={teacher.avatarColor}
            name={pickText(teacher.name, language)}
            canEdit={isAdmin}
            onPhotoChange={(nextUrl) => updateTeacher(teacher.id, { photoUrl: nextUrl })}
          />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#16211D]">
                {pickText(teacher.name, language)}
              </h2>
              {statusBadge(teacher.employmentStatus)}
            </div>
            <p className="mt-1 text-sm font-medium text-[#0F6E52]">
              {pickText(teacher.designation, language)}
              {teacher.department ? ` • ${pickText(teacher.department, language)}` : ''}
            </p>
            <p className="mt-1 text-xs text-[#55665F]">
              {language === 'bn' ? 'কোড:' : 'Code:'} {teacher.employeeCode} •{' '}
              {language === 'bn' ? 'যোগদান:' : 'Joined:'}{' '}
              {formatDateLocalized(teacher.joiningDate, language)}
            </p>
          </div>
        </div>
      </section>

      {/* Personal, Family & Contact Details */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <UserCheck className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'ব্যক্তিগত ও পারিবারিক তথ্য' : 'Personal & Family Details'}</span>
          </h3>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'পিতার নাম' : "Father's Name"}</dt>
              <dd className="font-semibold text-[#16211D]">
                {teacher.fatherName ? pickText(teacher.fatherName, language) : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মাতার নাম' : "Mother's Name"}</dt>
              <dd className="font-semibold text-[#16211D]">
                {teacher.motherName ? pickText(teacher.motherName, language) : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'জন্মতারিখ' : 'Date of Birth'}</dt>
              <dd className="font-medium text-[#16211D]">
                {teacher.dateOfBirth ? formatDateLocalized(teacher.dateOfBirth, language) : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'জাতীয় পরিচয়পত্র ও রক্তের গ্রুপ' : 'NID & Blood Group'}</dt>
              <dd className="font-medium text-[#16211D]">
                {teacher.nidNumber ?? '-'}
                {teacher.bloodGroup ? ` • ${teacher.bloodGroup}` : ''}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <Phone className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'মোবাইল' : 'Mobile'}</span>
              </dt>
              <dd className="font-semibold text-[#0F6E52]">{teacher.phone}</dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <Mail className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'ইমেইল' : 'Email'}</span>
              </dt>
              <dd className="break-all font-medium text-[#16211D]">{teacher.email}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'ঠিকানা' : 'Address'}</span>
              </dt>
              <dd className="mt-0.5 font-medium text-[#16211D]">
                {teacher.address ? pickText(teacher.address, language) : '-'}
              </dd>
            </div>
          </dl>
        </div>

        {/* Academic Qualification, Experience & Assigned Classes/Subjects */}
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <Briefcase className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'যোগ্যতা, অভিজ্ঞতা ও দায়িত্ব' : 'Qualification & Assignments'}</span>
          </h3>
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'শিক্ষাগত যোগ্যতা' : 'Qualification'}</dt>
              <dd className="font-semibold text-[#16211D]">{pickText(teacher.qualification, language)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'অভিজ্ঞতা' : 'Experience'}</dt>
              <dd className="font-medium text-[#16211D]">
                {teacher.experience ? pickText(teacher.experience, language) : '-'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'দায়িত্বপ্রাপ্ত বিভাগ ও শ্রেণি' : 'Assigned Branches & Classes'}</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {assignedBranches.map((b) => (
                  <span
                    key={b.id}
                    className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-[#0F6E52]"
                  >
                    {pickText(b.name, language)}
                  </span>
                ))}
                {assignedClasses.map((c) => (
                  <span
                    key={c.id}
                    className="rounded-full border border-[#D4DDD5] bg-[#FAFBF9] px-2.5 py-0.5 text-xs font-medium text-[#16211D]"
                  >
                    {pickText(c.name, language)}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'দায়িত্বপ্রাপ্ত বিষয়সমূহ' : 'Assigned Subjects'}</span>
              </dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {(teacher.assignedSubjects ?? []).length > 0
                  ? (teacher.assignedSubjects ?? []).map((subj, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-900"
                      >
                        {pickText(subj, language)}
                      </span>
                    ))
                  : '-'}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Salary Info & Emergency Contact */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <Banknote className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'বেতনসংক্রান্ত তথ্য' : 'Salary Information'}</span>
          </h3>
          {teacher.salaryInfo ? (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মূল বেতন' : 'Basic Salary'}</dt>
                <dd className="font-bold text-[#16211D]">
                  ৳ {formatNum(teacher.salaryInfo.basicSalary, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ভাতা / সম্মানি' : 'Allowance'}</dt>
                <dd className="font-bold text-[#16211D]">
                  ৳ {formatNum(teacher.salaryInfo.allowance, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মোট মাসিক বেতন' : 'Total Monthly'}</dt>
                <dd className="font-bold text-[#0F6E52]">৳ {formatNum(totalSalary, language)}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'পরিশোধ মাধ্যম' : 'Payment Method'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {pickText(teacher.salaryInfo.paymentMethod, language)}
                </dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-[#55665F]">
              {language === 'bn' ? 'বেতন তথ্য নির্ধারিত নয়।' : 'Salary details not configured.'}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <PhoneCall className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'জরুরি যোগাযোগ' : 'Emergency Contact'}</span>
          </h3>
          {teacher.emergencyContact ? (
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ব্যক্তির নাম' : 'Contact Name'}</dt>
                <dd className="font-semibold text-[#16211D]">
                  {pickText(teacher.emergencyContact.name, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'সম্পর্ক' : 'Relationship'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {pickText(teacher.emergencyContact.relation, language)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'জরুরি মোবাইল নম্বর' : 'Emergency Phone'}</dt>
                <dd className="font-bold text-[#0F6E52]">{teacher.emergencyContact.phone}</dd>
              </div>
            </dl>
          ) : (
            <p className="text-xs text-[#55665F]">
              {language === 'bn' ? 'জরুরি যোগাযোগ তথ্য নেই।' : 'No emergency contact recorded.'}
            </p>
          )}
        </div>
      </section>

      {/* Teacher Documents */}
      <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
        <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
          <FileText className="h-5 w-5 text-[#0F6E52]" />
          <span>{language === 'bn' ? 'সনদ ও প্রয়োজনীয় ডকুমেন্ট' : 'Certificates & Documents'}</span>
        </h3>
        <DocumentManagerPanel
          documents={teacher.documents ?? []}
          canEdit={isAdmin}
          onAddDocument={(doc) => addTeacherDocument(teacher.id, doc)}
          onRemoveDocument={(docId) => removeTeacherDocument(teacher.id, docId)}
        />
      </section>

      {/* Edit Teacher Profile Modal (Admin Only) */}
      <ModalDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={language === 'bn' ? 'শিক্ষকের প্রোফাইল সম্পাদনা' : 'Edit Teacher Profile'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4 text-sm">
          {editError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              {editError}
            </p>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষকের নাম (বাংলা)' : 'Name (Bengali)'} *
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
                {language === 'bn' ? 'নাম (ইংরেজি)' : 'Name (English)'}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষক কোড' : 'Employee Code'} *
              </label>
              <input
                type="text"
                required
                value={employeeCode}
                onChange={(e) => setEmployeeCode(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পদবি' : 'Designation'} *
              </label>
              <input
                type="text"
                required
                value={designationBn}
                onChange={(e) => setDesignationBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বিভাগ (Department)' : 'Department'}
              </label>
              <input
                type="text"
                value={departmentBn}
                onChange={(e) => setDepartmentBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অবস্থা (Status)' : 'Employment Status'}
              </label>
              <select
                value={employmentStatus}
                onChange={(e) =>
                  setEmploymentStatus(e.target.value as Teacher['employmentStatus'])
                }
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                <option value="active">{language === 'bn' ? 'সক্রিয় (Active)' : 'Active'}</option>
                <option value="on_leave">{language === 'bn' ? 'ছুটিতে (On Leave)' : 'On Leave'}</option>
                <option value="inactive">{language === 'bn' ? 'নিষ্ক্রিয় (Inactive)' : 'Inactive'}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পিতার নাম' : "Father's Name"} *
              </label>
              <input
                type="text"
                required
                value={fatherNameBn}
                onChange={(e) => setFatherNameBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'মাতার নাম' : "Mother's Name"} *
              </label>
              <input
                type="text"
                required
                value={motherNameBn}
                onChange={(e) => setMotherNameBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'জন্মতারিখ' : 'Date of Birth'} *
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'যোগদানের তারিখ' : 'Joining Date'} *
              </label>
              <input
                type="date"
                required
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'মোবাইল নম্বর' : 'Mobile'} *
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ইমেইল' : 'Email'} *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'NID নম্বর' : 'NID Number'}
              </label>
              <input
                type="text"
                value={nidNumber}
                onChange={(e) => setNidNumber(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'রক্তের গ্রুপ' : 'Blood Group'}
              </label>
              <input
                type="text"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ঠিকানা' : 'Address'} *
              </label>
              <input
                type="text"
                required
                value={addressBn}
                onChange={(e) => setAddressBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শিক্ষাগত যোগ্যতা' : 'Qualification'} *
              </label>
              <input
                type="text"
                required
                value={qualificationBn}
                onChange={(e) => setQualificationBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অভিজ্ঞতা' : 'Experience'}
              </label>
              <input
                type="text"
                value={experienceBn}
                onChange={(e) => setExperienceBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn'
                  ? 'দায়িত্বপ্রাপ্ত বিষয়সমূহ (কমা দিয়ে লিখুন)'
                  : 'Assigned Subjects (comma-separated)'}
              </label>
              <input
                type="text"
                value={subjectsText}
                onChange={(e) => setSubjectsText(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>

          {/* Assigned Branches & Classes Checkboxes */}
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs sm:grid-cols-2">
            <div>
              <p className="mb-1.5 font-bold text-[#16211D]">
                {language === 'bn' ? 'দায়িত্বপ্রাপ্ত বিভাগ' : 'Assigned Branches'}
              </p>
              <div className="space-y-1">
                {branches.map((b) => (
                  <label key={b.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={assignedBranchIds.includes(b.id)}
                      onChange={() => handleToggleBranch(b.id)}
                      className="accent-[#0F6E52]"
                    />
                    <span>{pickText(b.name, language)}</span>
                  </label>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-1.5 font-bold text-[#16211D]">
                {language === 'bn' ? 'দায়িত্বপ্রাপ্ত শ্রেণি' : 'Assigned Classes'}
              </p>
              <div className="grid max-h-32 grid-cols-2 gap-1 overflow-y-auto">
                {classes.map((c) => (
                  <label key={c.id} className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={assignedClassIds.includes(c.id)}
                      onChange={() => handleToggleClass(c.id)}
                      className="accent-[#0F6E52]"
                    />
                    <span className="truncate">{pickText(c.name, language)}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Salary & Emergency Contact */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'মূল বেতন (৳)' : 'Basic Salary'}
              </label>
              <input
                type="number"
                min={0}
                value={basicSalary}
                onChange={(e) => setBasicSalary(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ভাতা (৳)' : 'Allowance'}
              </label>
              <input
                type="number"
                min={0}
                value={allowance}
                onChange={(e) => setAllowance(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'বেতন মাধ্যম' : 'Payment Method'}
              </label>
              <input
                type="text"
                value={paymentMethodBn}
                onChange={(e) => setPaymentMethodBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'জরুরি যোগাযোগ (নাম)' : 'Emergency Name'} *
              </label>
              <input
                type="text"
                required
                value={emergencyNameBn}
                onChange={(e) => setEmergencyNameBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'সম্পর্ক' : 'Relationship'}
              </label>
              <input
                type="text"
                value={emergencyRelationBn}
                onChange={(e) => setEmergencyRelationBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'জরুরি মোবাইল' : 'Emergency Phone'} *
              </label>
              <input
                type="tel"
                required
                value={emergencyPhone}
                onChange={(e) => setEmergencyPhone(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditOpen(false)}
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
