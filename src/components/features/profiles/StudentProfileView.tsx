'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  Award,
  Building2,
  CalendarCheck,
  Edit3,
  FileText,
  GraduationCap,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateLocalized, formatNum, pickText, UI_LABELS } from '@/lib/i18n';
import { PageHeader } from '@/components/ui/PageHeader';
import { ModalDrawer } from '@/components/ui/ModalDrawer';
import { AttendanceBadge, RecordStatusBadge } from '@/components/ui/StatusBadge';
import {
  DocumentManagerPanel,
  PhotoUploadControl,
} from '@/components/ui/ProfileMediaControls';

export function StudentProfileView() {
  const params = useParams<{ id: string }>();
  const studentId = params?.id ?? '';

  const {
    language,
    previewRole,
    previewTeacherId,
    previewGuardianId,
    settings,
    students,
    teachers,
    guardians,
    branches,
    classes,
    studentAttendance,
    examResults,
    exams,
    updateStudent,
    addStudentDocument,
    removeStudentDocument,
    toggleArchiveStudent,
  } = useApp();

  const student = students.find((s) => s.id === studentId);
  const isAdmin = previewRole === 'super_admin';
  const activeTeacher = teachers.find((t) => t.id === previewTeacherId);
  const activeGuardian = guardians.find((g) => g.id === previewGuardianId);

  const [editOpen, setEditOpen] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Edit form state initialized lazily when opening modal
  const [nameBn, setNameBn] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [admissionNo, setAdmissionNo] = useState('');
  const [rollNumber, setRollNumber] = useState(1);
  const [branchId, setBranchId] = useState('');
  const [classId, setClassId] = useState('');
  const [departmentBn, setDepartmentBn] = useState('');
  const [admissionDate, setAdmissionDate] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [bloodGroup, setBloodGroup] = useState('');
  const [fatherNameBn, setFatherNameBn] = useState('');
  const [motherNameBn, setMotherNameBn] = useState('');
  const [guardianId, setGuardianId] = useState('');
  const [guardianContact, setGuardianContact] = useState('');
  const [addressBn, setAddressBn] = useState('');
  const [isResidential, setIsResidential] = useState(false);
  const [isOrphanSupported, setIsOrphanSupported] = useState(false);
  const [prevInstNameBn, setPrevInstNameBn] = useState('');
  const [prevInstClassBn, setPrevInstClassBn] = useState('');
  const [prevInstNotesBn, setPrevInstNotesBn] = useState('');
  const [status, setStatus] = useState<'active' | 'inactive'>('active');

  if (!student) {
    return (
      <div className="space-y-4">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'শিক্ষার্থী তালিকায় ফিরুন' : 'Back to Students'}</span>
        </Link>
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-8 text-center">
          <p className="text-base font-bold text-[#16211D]">
            {language === 'bn' ? 'শিক্ষার্থী খুঁজে পাওয়া যায়নি' : 'Student not found'}
          </p>
        </div>
      </div>
    );
  }

  // Enforce role-based access rules
  const hasAccess =
    isAdmin ||
    (previewRole === 'teacher' &&
      Boolean(activeTeacher?.assignedClassIds.includes(student.classId))) ||
    (previewRole === 'guardian' &&
      Boolean(activeGuardian?.linkedStudentIds.includes(student.id)));

  if (!hasAccess) {
    return (
      <div className="space-y-4">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{language === 'bn' ? 'শিক্ষার্থী তালিকায় ফিরুন' : 'Back to Students'}</span>
        </Link>
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-900">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
          <div>
            <p className="font-bold">
              {language === 'bn' ? 'প্রবেশাধিকার সীমিত' : 'Access Restricted'}
            </p>
            <p className="mt-1 text-xs">
              {previewRole === 'teacher'
                ? language === 'bn'
                  ? 'শিক্ষক শুধুমাত্র নিজের নির্ধারিত শ্রেণির শিক্ষার্থীদের প্রোফাইল দেখতে পারবেন।'
                  : 'Teachers can only view profiles of students in their assigned classes.'
                : language === 'bn'
                  ? 'অভিভাবক শুধুমাত্র নিজের সংযুক্ত সন্তানদের প্রোফাইল দেখতে পারবেন।'
                  : 'Guardians can only view profiles of their linked children.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const branch = branches.find((b) => b.id === student.branchId);
  const cls = classes.find((c) => c.id === student.classId);
  const guardian = guardians.find((g) => g.id === student.guardianId);
  const attendanceList = studentAttendance.filter((a) => a.studentId === student.id);
  const publishedExamIds = new Set(
    exams.filter((e) => e.status === 'published').map((e) => e.id)
  );
  const resultsList = examResults.filter(
    (r) =>
      r.studentId === student.id &&
      (previewRole !== 'guardian' ||
        (publishedExamIds.has(r.examId) && r.submissionStatus !== 'draft'))
  );
  const displayStudentCode = student.studentCode ?? student.id.toUpperCase();

  const openEditModal = () => {
    setEditError(null);
    setNameBn(student.name.bn);
    setNameEn(student.name.en);
    setStudentCode(displayStudentCode);
    setAdmissionNo(student.admissionNo);
    setRollNumber(student.rollNumber);
    setBranchId(student.branchId);
    setClassId(student.classId);
    setDepartmentBn(student.department?.bn ?? (branch ? branch.name.bn : ''));
    setAdmissionDate(student.admissionDate);
    setDateOfBirth(student.dateOfBirth);
    setGender(student.gender ?? 'male');
    setBloodGroup(student.bloodGroup ?? '');
    setFatherNameBn(student.fatherName.bn);
    setMotherNameBn(student.motherName.bn);
    setGuardianId(student.guardianId);
    setGuardianContact(student.guardianContact);
    setAddressBn(student.address.bn);
    setIsResidential(student.isResidential);
    setIsOrphanSupported(student.isOrphanSupported);
    setPrevInstNameBn(student.previousInstitution?.name.bn ?? '');
    setPrevInstClassBn(student.previousInstitution?.lastClass.bn ?? '');
    setPrevInstNotesBn(student.previousInstitution?.notes?.bn ?? '');
    setStatus(student.status);
    setEditOpen(true);
  };

  const handleSaveEdit = (e: FormEvent) => {
    e.preventDefault();
    if (
      !nameBn.trim() ||
      !studentCode.trim() ||
      !admissionNo.trim() ||
      !fatherNameBn.trim() ||
      !motherNameBn.trim() ||
      !guardianContact.trim() ||
      !addressBn.trim() ||
      !dateOfBirth ||
      !admissionDate ||
      !branchId ||
      !classId
    ) {
      setEditError(
        language === 'bn'
          ? 'প্রয়োজনীয় সকল তথ্য (নাম, Student ID, ভর্তি নম্বর, পিতা-মাতার নাম, জন্মতারিখ, ভর্তির তারিখ, ঠিকানা ও অভিভাবকের নম্বর) পূরণ করা আবশ্যক।'
          : 'All required fields (Name, Student ID, Admission No, Parents, DOB, Admission Date, Address, and Guardian Contact) must be filled before saving.'
      );
      return;
    }

    const chosenClasses = classes.filter((c) => c.branchId === branchId);
    const validClassId = chosenClasses.some((c) => c.id === classId)
      ? classId
      : chosenClasses[0]?.id ?? student.classId;

    updateStudent(student.id, {
      name: { bn: nameBn.trim(), en: nameEn.trim() || nameBn.trim() },
      studentCode: studentCode.trim(),
      admissionNo: admissionNo.trim(),
      rollNumber: Number(rollNumber) || 1,
      branchId,
      classId: validClassId,
      department: departmentBn.trim()
        ? { bn: departmentBn.trim(), en: departmentBn.trim() }
        : undefined,
      admissionDate,
      dateOfBirth,
      gender,
      bloodGroup: bloodGroup.trim() || undefined,
      fatherName: { bn: fatherNameBn.trim(), en: fatherNameBn.trim() },
      motherName: { bn: motherNameBn.trim(), en: motherNameBn.trim() },
      guardianId,
      guardianContact: guardianContact.trim(),
      address: { bn: addressBn.trim(), en: addressBn.trim() },
      isResidential,
      isOrphanSupported,
      previousInstitution: prevInstNameBn.trim()
        ? {
            name: { bn: prevInstNameBn.trim(), en: prevInstNameBn.trim() },
            lastClass: {
              bn: prevInstClassBn.trim() || 'প্রযোজ্য নয়',
              en: prevInstClassBn.trim() || 'N/A',
            },
            notes: prevInstNotesBn.trim()
              ? { bn: prevInstNotesBn.trim(), en: prevInstNotesBn.trim() }
              : undefined,
          }
        : undefined,
      status,
    });
    setEditOpen(false);
  };

  const editBranchClasses = classes.filter((c) => c.branchId === branchId);

  return (
    <div className="space-y-6">
      {/* Print-Only Institution Letterhead */}
      <div className="hidden border-b-2 border-[#0F6E52] pb-3 text-center print:block">
        <h2 className="text-lg font-bold text-[#16211D]">{pickText(settings.name, language)}</h2>
        <p className="text-xs text-[#55665F]">
          {pickText(settings.address, language)} • {settings.phone}
        </p>
        <p className="mt-1 text-sm font-bold text-[#0F6E52]">
          {language === 'bn' ? 'শিক্ষার্থীর পূর্ণাঙ্গ প্রোফাইল' : 'Official Student Profile'}
        </p>
      </div>

      <div className="no-print">
        <Link
          href="/students"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F6E52] hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{language === 'bn' ? 'শিক্ষার্থী তালিকায় ফিরুন' : 'Back to Students'}</span>
        </Link>
      </div>

      <PageHeader
        title={pickText(student.name, language)}
        subtitle={`${displayStudentCode} • ${student.admissionNo} • ${
          branch ? pickText(branch.name, language) : ''
        } • ${cls ? pickText(cls.name, language) : ''}`}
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
                  onClick={() => toggleArchiveStudent(student.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  {student.status === 'active' ? (
                    <>
                      <Archive className="h-4 w-4" />
                      <span>{language === 'bn' ? 'নিষ্ক্রিয় / আর্কাইভ' : 'Archive'}</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="h-4 w-4" />
                      <span>{language === 'bn' ? 'সক্রিয় করুন' : 'Activate'}</span>
                    </>
                  )}
                </button>
              </>
            ) : null}
          </div>
        }
      />

      {/* Profile Header Card */}
      <section className="rounded-xl border border-[#E2E7E1] bg-white p-5">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <PhotoUploadControl
              photoUrl={student.photoUrl}
              initials={student.avatarInitials}
              avatarColor={student.avatarColor}
              name={pickText(student.name, language)}
              canEdit={isAdmin}
              onPhotoChange={(nextUrl) => updateStudent(student.id, { photoUrl: nextUrl })}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-bold text-[#16211D]">
                  {pickText(student.name, language)}
                </h2>
                <RecordStatusBadge status={student.status} />
                {student.isOrphanSupported ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                    {language === 'bn' ? 'এতিমখানা সহায়তাভুক্ত' : 'Orphan Support'}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-[#55665F]">
                {language === 'bn' ? 'বাংলা নাম:' : 'Bengali:'} {student.name.bn} •{' '}
                {language === 'bn' ? 'ইংরেজি:' : 'English:'} {student.name.en}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-3 text-xs font-medium text-[#22332D]">
                <span>
                  <strong className="text-[#55665F]">Student ID:</strong> {displayStudentCode}
                </span>
                <span>
                  <strong className="text-[#55665F]">
                    {language === 'bn' ? 'ভর্তি নম্বর:' : 'Admission No:'}
                  </strong>{' '}
                  {student.admissionNo}
                </span>
                <span>
                  <strong className="text-[#55665F]">
                    {language === 'bn' ? 'রোল:' : 'Roll:'}
                  </strong>{' '}
                  {formatNum(student.rollNumber, language)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Details Grid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Personal & Family Info */}
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <GraduationCap className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'ব্যক্তিগত ও পারিবারিক তথ্য' : 'Personal & Family Details'}</span>
          </h3>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'পিতার নাম' : "Father's Name"}</dt>
              <dd className="font-semibold text-[#16211D]">{pickText(student.fatherName, language)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মাতার নাম' : "Mother's Name"}</dt>
              <dd className="font-semibold text-[#16211D]">{pickText(student.motherName, language)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'জন্মতারিখ' : 'Date of Birth'}</dt>
              <dd className="font-medium text-[#16211D]">{formatDateLocalized(student.dateOfBirth, language)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'লিঙ্গ ও রক্তের গ্রুপ' : 'Gender & Blood Group'}</dt>
              <dd className="font-medium text-[#16211D]">
                {student.gender === 'female'
                  ? language === 'bn'
                    ? 'ছাত্রী'
                    : 'Female'
                  : language === 'bn'
                    ? 'ছাত্র'
                    : 'Male'}
                {student.bloodGroup ? ` • ${student.bloodGroup}` : ''}
              </dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <MapPin className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'স্থায়ী ও বর্তমান ঠিকানা' : 'Address'}</span>
              </dt>
              <dd className="mt-0.5 font-medium text-[#16211D]">{pickText(student.address, language)}</dd>
            </div>
          </dl>
        </div>

        {/* Academic, Branch, Guardian & Residential Info */}
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <Building2 className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'শাখা, শ্রেণি ও অভিভাবক তথ্য' : 'Academic & Guardian Info'}</span>
          </h3>
          <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'শাখা / বিভাগ' : 'Branch & Department'}</dt>
              <dd className="font-semibold text-[#16211D]">
                {branch ? pickText(branch.name, language) : '-'}
                {student.department ? ` (${pickText(student.department, language)})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'শ্রেণি' : 'Class'}</dt>
              <dd className="font-semibold text-[#0F6E52]">{cls ? pickText(cls.name, language) : '-'}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'ভর্তির তারিখ' : 'Admission Date'}</dt>
              <dd className="font-medium text-[#16211D]">{formatDateLocalized(student.admissionDate, language)}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'আবাসিক অবস্থা' : 'Residency Status'}</dt>
              <dd className="font-medium text-[#16211D]">
                {student.isResidential
                  ? language === 'bn'
                    ? 'আবাসিক'
                    : 'Residential'
                  : language === 'bn'
                    ? 'অনাবাসিক'
                    : 'Non-Residential'}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'অভিভাবকের নাম ও সম্পর্ক' : 'Guardian'}</dt>
              <dd className="font-medium text-[#16211D]">
                {guardian
                  ? `${pickText(guardian.name, language)} (${pickText(guardian.relation, language)})`
                  : '-'}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1 text-xs text-[#55665F]">
                <Phone className="h-3.5 w-3.5" />
                <span>{language === 'bn' ? 'অভিভাবকের মোবাইল' : 'Guardian Mobile'}</span>
              </dt>
              <dd className="font-semibold text-[#0F6E52]">{student.guardianContact}</dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Previous Institution & Required Documents */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            {language === 'bn' ? 'পূর্ববর্তী প্রতিষ্ঠানের তথ্য' : 'Previous Institution Information'}
          </h3>
          {student.previousInstitution ? (
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'প্রতিষ্ঠানের নাম' : 'Institution Name'}</dt>
                <dd className="font-semibold text-[#16211D]">
                  {pickText(student.previousInstitution.name, language)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'সর্বশেষ শ্রেণি' : 'Last Class'}</dt>
                <dd className="font-medium text-[#16211D]">
                  {pickText(student.previousInstitution.lastClass, language)}
                </dd>
              </div>
              {student.previousInstitution.notes ? (
                <div>
                  <dt className="text-xs text-[#55665F]">{language === 'bn' ? 'মন্তব্য / ছাড়পত্র তথ্য' : 'Notes / TC Info'}</dt>
                  <dd className="text-xs text-[#55665F]">
                    {pickText(student.previousInstitution.notes, language)}
                  </dd>
                </div>
              ) : null}
            </dl>
          ) : (
            <p className="rounded-xl bg-[#FAFBF9] px-4 py-3 text-xs text-[#55665F]">
              {language === 'bn'
                ? 'পূর্ববর্তী প্রতিষ্ঠানের তথ্য এখনো যোগ করা হয়নি।'
                : 'No previous institution details recorded.'}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 border-b border-[#EEF2EE] pb-2.5 text-base font-bold text-[#16211D]">
            <FileText className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'প্রয়োজনীয় ডকুমেন্টসমূহ' : 'Required Documents'}</span>
          </h3>
          <DocumentManagerPanel
            documents={student.documents ?? []}
            canEdit={isAdmin}
            onAddDocument={(doc) => addStudentDocument(student.id, doc)}
            onRemoveDocument={(docId) => removeStudentDocument(student.id, docId)}
          />
        </div>
      </section>

      {/* Attendance & Exam Results History */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#16211D]">
            <CalendarCheck className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'সাম্প্রতিক হাজিরার ইতিহাস' : 'Recent Attendance History'}</span>
          </h3>
          {attendanceList.length === 0 ? (
            <p className="text-xs text-[#55665F]">
              {language === 'bn' ? 'কোনো হাজিরার রেকর্ড নেই।' : 'No attendance records.'}
            </p>
          ) : (
            <div className="divide-y divide-[#EEF2EE] rounded-xl border border-[#E2E7E1]">
              {attendanceList.slice(0, 6).map((a) => (
                <div key={a.id} className="flex items-center justify-between px-3.5 py-2 text-xs">
                  <span className="font-medium text-[#22332D]">{formatDateLocalized(a.date, language)}</span>
                  <AttendanceBadge status={a.status} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#E2E7E1] bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-[#16211D]">
            <Award className="h-5 w-5 text-[#0F6E52]" />
            <span>{language === 'bn' ? 'পরীক্ষার ফলাফল' : 'Examination Results'}</span>
          </h3>
          {resultsList.length === 0 ? (
            <p className="text-xs text-[#55665F]">
              {language === 'bn' ? 'কোনো পরীক্ষার ফলাফল প্রকাশিত হয়নি।' : 'No published exam results.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {resultsList.map((res) => {
                const ex = exams.find((e) => e.id === res.examId);
                return (
                  <div key={res.id} className="rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs">
                    <div className="flex items-center justify-between font-bold text-[#16211D]">
                      <span>{ex ? pickText(ex.title, language) : ''}</span>
                      <span className="text-[#0F6E52]">
                        {res.grade} • #{formatNum(res.meritPosition, language)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#55665F]">
                      {formatNum(res.totalObtained, language)} / {formatNum(res.totalPossible, language)} (
                      {formatNum(res.percentage, language)}%)
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Edit Student Profile Modal (Admin Only) */}
      <ModalDrawer
        open={editOpen}
        onClose={() => setEditOpen(false)}
        title={language === 'bn' ? 'শিক্ষার্থীর প্রোফাইল সম্পাদনা' : 'Edit Student Profile'}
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
                {language === 'bn' ? 'শিক্ষার্থীর নাম (বাংলা)' : 'Full Name (Bengali)'} *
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
                {language === 'bn' ? 'নাম (ইংরেজি)' : 'Full Name (English)'}
              </label>
              <input
                type="text"
                value={nameEn}
                onChange={(e) => setNameEn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Student ID *</label>
              <input
                type="text"
                required
                value={studentCode}
                onChange={(e) => setStudentCode(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'ভর্তি নম্বর' : 'Admission Number'} *
              </label>
              <input
                type="text"
                required
                value={admissionNo}
                onChange={(e) => setAdmissionNo(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শাখা' : 'Branch'} *
              </label>
              <select
                value={branchId}
                onChange={(e) => {
                  const next = e.target.value;
                  setBranchId(next);
                  const first = classes.find((c) => c.branchId === next);
                  if (first) setClassId(first.id);
                }}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {pickText(b.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'শ্রেণি' : 'Class'} *
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {editBranchClasses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {pickText(c.name, language)}
                  </option>
                ))}
              </select>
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
                {language === 'bn' ? 'রোল নম্বর' : 'Roll Number'}
              </label>
              <input
                type="number"
                min={1}
                value={rollNumber}
                onChange={(e) => setRollNumber(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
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
                {language === 'bn' ? 'ভর্তির তারিখ' : 'Admission Date'} *
              </label>
              <input
                type="date"
                required
                value={admissionDate}
                onChange={(e) => setAdmissionDate(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অভিভাবক' : 'Guardian'}
              </label>
              <select
                value={guardianId}
                onChange={(e) => setGuardianId(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                {guardians.map((g) => (
                  <option key={g.id} value={g.id}>
                    {pickText(g.name, language)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'অভিভাবকের মোবাইল' : 'Guardian Mobile'} *
              </label>
              <input
                type="tel"
                required
                value={guardianContact}
                onChange={(e) => setGuardianContact(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'লিঙ্গ' : 'Gender'}
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as 'male' | 'female')}
                className="w-full rounded-lg border border-[#D4DDD5] bg-white px-3 py-2"
              >
                <option value="male">{language === 'bn' ? 'ছাত্র' : 'Male'}</option>
                <option value="female">{language === 'bn' ? 'ছাত্রী' : 'Female'}</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'রক্তের গ্রুপ ও অবস্থা' : 'Blood Group & Status'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value)}
                  placeholder="O+"
                  className="rounded-lg border border-[#D4DDD5] px-2.5 py-2"
                />
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'active' | 'inactive')}
                  className="rounded-lg border border-[#D4DDD5] bg-white px-2 py-2"
                >
                  <option value="active">{language === 'bn' ? 'সক্রিয়' : 'Active'}</option>
                  <option value="inactive">{language === 'bn' ? 'নিষ্ক্রিয়' : 'Inactive'}</option>
                </select>
              </div>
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
                {language === 'bn' ? 'পূর্ববর্তী প্রতিষ্ঠানের নাম' : 'Previous Institution'}
              </label>
              <input
                type="text"
                value={prevInstNameBn}
                onChange={(e) => setPrevInstNameBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পূর্ববর্তী শ্রেণি' : 'Previous Class'}
              </label>
              <input
                type="text"
                value={prevInstClassBn}
                onChange={(e) => setPrevInstClassBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">
                {language === 'bn' ? 'পূর্ববর্তী প্রতিষ্ঠান মন্তব্য' : 'Previous Institution Notes'}
              </label>
              <input
                type="text"
                value={prevInstNotesBn}
                onChange={(e) => setPrevInstNotesBn(e.target.value)}
                className="w-full rounded-lg border border-[#D4DDD5] px-3 py-2"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs">
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isResidential}
                onChange={(e) => setIsResidential(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>{language === 'bn' ? 'আবাসিক শিক্ষার্থী' : 'Residential Student'}</span>
            </label>
            <label className="inline-flex items-center gap-2">
              <input
                type="checkbox"
                checked={isOrphanSupported}
                onChange={(e) => setIsOrphanSupported(e.target.checked)}
                className="h-4 w-4 accent-[#0F6E52]"
              />
              <span>{language === 'bn' ? 'এতিমখানা সহায়তাভুক্ত' : 'Orphan Support'}</span>
            </label>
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
