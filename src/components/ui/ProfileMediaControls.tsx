'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Camera, FileText, Trash2, Upload } from 'lucide-react';
import { useApp } from '@/context/AppContext';
import { formatDateLocalized, formatNum, pickText } from '@/lib/i18n';
import { TODAY_ISO } from '@/data/sample-data';
import type { ProfileDocument } from '@/types/domain';

export function PhotoUploadControl({
  photoUrl,
  initials,
  avatarColor,
  name,
  canEdit,
  onPhotoChange,
}: {
  photoUrl?: string;
  initials: string;
  avatarColor: string;
  name: string;
  canEdit: boolean;
  onPhotoChange: (nextUrl: string | undefined) => void;
}) {
  const { language } = useApp();

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onPhotoChange(reader.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="flex flex-col items-center gap-2 sm:items-start">
      <div className="relative h-24 w-24 overflow-hidden rounded-2xl border-2 border-[#DCE5DD] shadow-xs">
        {photoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={photoUrl}
            alt={name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div
            className="flex h-full w-full items-center justify-center text-2xl font-bold text-white"
            style={{ backgroundColor: avatarColor }}
          >
            {initials}
          </div>
        )}
      </div>

      {canEdit ? (
        <div className="no-print flex flex-wrap items-center gap-2">
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-1 text-xs font-semibold text-[#16211D] hover:border-[#0F6E52] hover:text-[#0F6E52]">
            <Camera className="h-3.5 w-3.5" />
            <span>{language === 'bn' ? 'ছবি আপলোড' : 'Upload Photo'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
          </label>
          {photoUrl ? (
            <button
              type="button"
              onClick={() => onPhotoChange(undefined)}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-medium text-rose-700 hover:bg-rose-100"
            >
              <Trash2 className="h-3 w-3" />
              <span>{language === 'bn' ? 'সরান' : 'Remove'}</span>
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

const DOC_CATEGORIES: Array<{
  id: ProfileDocument['category'];
  bn: string;
  en: string;
}> = [
  { id: 'birth_certificate', bn: 'জন্ম নিবন্ধন সনদ', en: 'Birth Certificate' },
  { id: 'nid', bn: 'জাতীয় পরিচয়পত্র (NID)', en: 'National ID (NID)' },
  { id: 'academic_tc', bn: 'ছাড়পত্র / শিক্ষা সনদ', en: 'Academic / TC Document' },
  { id: 'photo', bn: 'পাসপোর্ট ছবি', en: 'Passport Photo' },
  { id: 'other', bn: 'অন্যান্য ডকুমেন্ট', en: 'Other Document' },
];

export function DocumentManagerPanel({
  documents,
  canEdit,
  onAddDocument,
  onRemoveDocument,
}: {
  documents: ProfileDocument[];
  canEdit: boolean;
  onAddDocument: (doc: ProfileDocument) => void;
  onRemoveDocument: (docId: string) => void;
}) {
  const { language } = useApp();
  const [titleText, setTitleText] = useState('');
  const [category, setCategory] = useState<ProfileDocument['category']>('birth_certificate');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | undefined>(undefined);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleFilePick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    setUploadError(null);
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setPreviewUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    } else {
      setPreviewUrl(undefined);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const chosenCat = DOC_CATEGORIES.find((c) => c.id === category);
    if (!selectedFile) {
      setUploadError(
        language === 'bn'
          ? 'অনুগ্রহ করে আপলোড করার জন্য একটি ফাইল নির্বাচন করুন।'
          : 'Please select a file to attach.'
      );
      return;
    }
    const labelBn = titleText.trim() || chosenCat?.bn || 'ডকুমেন্ট';
    const labelEn = titleText.trim() || chosenCat?.en || 'Document';
    onAddDocument({
      id: `doc-${Date.now()}`,
      title: { bn: labelBn, en: labelEn },
      category,
      fileName: selectedFile.name,
      fileSizeKb: Math.max(1, Math.round(selectedFile.size / 1024)),
      uploadedAt: TODAY_ISO,
      previewUrl,
    });
    setTitleText('');
    setSelectedFile(null);
    setPreviewUrl(undefined);
    setUploadError(null);
  };

  return (
    <div className="space-y-4">
      {documents.length === 0 ? (
        <p className="rounded-xl bg-[#FAFBF9] px-4 py-3 text-xs text-[#55665F]">
          {language === 'bn'
            ? 'এখনো কোনো ডকুমেন্ট সংযুক্ত করা হয়নি।'
            : 'No documents attached yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {documents.map((doc) => (
            <div
              key={doc.id}
              className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E7E1] bg-[#FAFBF9] p-3 text-xs"
            >
              <div className="flex min-w-0 items-start gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-[#0F6E52]">
                  <FileText className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-bold text-[#16211D]">
                    {pickText(doc.title, language)}
                  </p>
                  <p className="truncate text-[11px] text-[#55665F]">{doc.fileName}</p>
                  <p className="mt-0.5 text-[11px] text-[#64756E]">
                    {doc.fileSizeKb ? `${formatNum(doc.fileSizeKb, language)} KB • ` : ''}
                    {formatDateLocalized(doc.uploadedAt, language)}
                  </p>
                </div>
              </div>
              {canEdit ? (
                <button
                  type="button"
                  onClick={() => onRemoveDocument(doc.id)}
                  aria-label={language === 'bn' ? 'ডকুমেন্ট মুছুন' : 'Remove document'}
                  className="no-print shrink-0 rounded-md p-1 text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ) : null}
            </div>
          ))}
        </div>
      )}

      {canEdit ? (
        <form
          onSubmit={handleSubmit}
          className="no-print space-y-3 rounded-xl border border-dashed border-[#C7D4C9] bg-[#FAFBF9] p-4 text-xs"
        >
          <p className="font-bold text-[#16211D]">
            {language === 'bn'
              ? 'নতুন ডকুমেন্ট আপলোড (স্থানীয় প্রিভিউ)'
              : 'Upload Document (Local Preview)'}
          </p>
          {uploadError ? (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-rose-800">
              {uploadError}
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <select
              value={category}
              onChange={(e) =>
                setCategory(e.target.value as ProfileDocument['category'])
              }
              className="rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-2 text-xs"
            >
              {DOC_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {language === 'bn' ? c.bn : c.en}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={titleText}
              onChange={(e) => setTitleText(e.target.value)}
              placeholder={
                language === 'bn'
                  ? 'ডকুমেন্টের শিরোনাম (ঐচ্ছিক)'
                  : 'Document title (optional)'
              }
              className="rounded-lg border border-[#D4DDD5] bg-white px-2.5 py-2 text-xs"
            />
            <label className="flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-[#D4DDD5] bg-white px-3 py-2 font-semibold text-[#16211D] hover:border-[#0F6E52]">
              <Upload className="h-3.5 w-3.5 text-[#0F6E52]" />
              <span className="truncate">
                {selectedFile
                  ? selectedFile.name
                  : language === 'bn'
                    ? 'ফাইল নির্বাচন করুন'
                    : 'Choose File'}
              </span>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="rounded-lg bg-[#0F6E52] px-3.5 py-1.5 font-semibold text-white hover:bg-[#0B5640]"
            >
              {language === 'bn' ? 'ডকুমেন্ট সংযুক্ত করুন' : 'Attach Document'}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
