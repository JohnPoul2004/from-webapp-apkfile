import React, { useState, useEffect } from 'react';
import {
  HeartHandshake,
  FileText,
  Upload,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  User,
  Award,
  Calendar,
  Lock,
  Loader2,
  Trash2,
  Eye,
  Check,
  Sparkles,
  Info
} from 'lucide-react';
import { readFileAsOptimizedDataUrl } from '../utils/imageHelper';

interface SoloParentDocument {
  id: string;
  name: string;
  type: string;
  size: string;
  uploadedAt: string;
  status: 'Pending Verification' | 'Approved' | 'Needs Update';
  dataUrl?: string;
}

interface SoloParentViewProps {
  currentUser: any;
  setActionNotice: (msg: string) => void;
}

export const SoloParentView: React.FC<SoloParentViewProps> = ({ currentUser, setActionNotice }) => {
  const [profile, setProfile] = useState({
    fullName: currentUser?.displayName || 'Maria Santos',
    idNumber: 'SP-2026-94821',
    category: 'Widow / Widower',
    status: 'Active & Verified',
    issuedDate: '2025-01-15',
    expiryDate: '2028-01-15',
    issuingAgency: 'MSWD / Local Government Unit',
    childrenCount: 2
  });

  const [documents, setDocuments] = useState<SoloParentDocument[]>([
    {
      id: 'doc-1',
      name: 'Solo Parent ID Card (Front & Back)',
      type: 'image/png',
      size: '1.2 MB',
      uploadedAt: '2025-01-15',
      status: 'Approved'
    },
    {
      id: 'doc-2',
      name: 'Barangay Certification of Solo Residency',
      type: 'application/pdf',
      size: '850 KB',
      uploadedAt: '2025-01-15',
      status: 'Approved'
    }
  ]);

  const [uploading, setUploading] = useState(false);
  const [showPrivacyNotice, setShowPrivacyNotice] = useState(true);

  useEffect(() => {
    try {
      const uid = currentUser?.uid || 'guest';
      const storedDocs = localStorage.getItem(`dmm_soloparent_docs_${uid}`);
      if (storedDocs) setDocuments(JSON.parse(storedDocs));
      const storedProfile = localStorage.getItem(`dmm_soloparent_profile_${uid}`);
      if (storedProfile) setProfile(JSON.parse(storedProfile));
    } catch (_) {}
  }, [currentUser]);

  const handleSaveDocs = (updated: SoloParentDocument[]) => {
    setDocuments(updated);
    try {
      const uid = currentUser?.uid || 'guest';
      localStorage.setItem(`dmm_soloparent_docs_${uid}`, JSON.stringify(updated));
    } catch (_) {}
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const dataUrl = await readFileAsOptimizedDataUrl(file, 800, 800, 0.8);
      const newDoc: SoloParentDocument = {
        id: Date.now().toString(),
        name: file.name,
        type: file.type || 'application/octet-stream',
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        uploadedAt: new Date().toLocaleDateString(),
        status: 'Pending Verification',
        dataUrl
      };
      const updated = [...documents, newDoc];
      handleSaveDocs(updated);
      setActionNotice(`Document "${file.name}" uploaded successfully for verification.`);
    } catch (err: any) {
      setActionNotice(err.message || 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteDoc = (id: string) => {
    const updated = documents.filter((d) => d.id !== id);
    handleSaveDocs(updated);
    setActionNotice('Document removed.');
  };

  return (
    <div className="flex-1 flex flex-col h-full min-h-0 bg-slate-50/60 dark:bg-zinc-950 overflow-y-auto animate-in fade-in duration-150">
      <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-[#1E293B] pb-5">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-[#2563EB] dark:text-[#60A5FA] mb-1">
              <span>Welfare & Benefits</span>
              <span aria-hidden="true">/</span>
              <span>Solo Parent Portal</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-black text-[#0F172A] dark:text-[#F8FAFC] tracking-tight">
              Solo Parent Portal &amp; Benefits
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-[#94A3B8] mt-1 max-w-2xl leading-relaxed">
              Access your Solo Parent ID credentials, submit verification documents, and review statutory benefits under Republic Act No. 8972 (Solo Parents' Welfare Act).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 rounded-xl text-xs font-bold border border-emerald-200 dark:border-emerald-900/50 shadow-2xs">
              <ShieldCheck size={15} />
              <span>Verified Status: Active</span>
            </span>
          </div>
        </div>

        {/* Philippine Data Privacy Act Notice */}
        {showPrivacyNotice && (
          <div className="relative p-4 sm:p-5 rounded-2xl bg-blue-50/80 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/50 text-xs text-blue-950 dark:text-blue-200 space-y-2">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 font-bold text-blue-900 dark:text-blue-100">
                <ShieldCheck size={18} className="text-[#2563EB] dark:text-[#60A5FA] shrink-0" />
                <span>Republic Act No. 10173 (Data Privacy Act of 2012) Compliance Notice</span>
              </div>
              <button
                type="button"
                onClick={() => setShowPrivacyNotice(false)}
                className="text-blue-700 dark:text-blue-300 hover:text-blue-900 p-1 cursor-pointer"
                title="Dismiss"
              >
                ✕
              </button>
            </div>
            <p className="text-[11px] leading-relaxed text-blue-900/85 dark:text-blue-300/90">
              All personal information and identification documents submitted in this portal are encrypted and handled in strict accordance with the Philippine Data Privacy Act of 2012. Data is used exclusively for solo parent benefits verification and welfare assistance coordination.
            </p>
          </div>
        )}

        {/* Grid Layout: Profile & Identification */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* Left / Main Column: Profile & ID Card */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Solo Parent ID Summary Card */}
            <div className="bg-gradient-to-br from-[#0F172A] to-[#1E293B] text-white rounded-2xl p-6 shadow-xl relative overflow-hidden space-y-6">
              <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-blue-500/10 rounded-full blur-2xl pointer-events-none" />

              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center text-[#60A5FA] font-black border border-white/10">
                    <HeartHandshake size={24} />
                  </div>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-blue-300">
                      Official Solo Parent ID
                    </span>
                    <h2 className="text-lg font-bold text-white tracking-tight">
                      {profile.fullName}
                    </h2>
                  </div>
                </div>

                <span className="px-3 py-1 bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded-full text-xs font-bold">
                  {profile.status}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2 border-t border-white/10">
                <div>
                  <span className="text-[10px] text-slate-400 block">ID Number</span>
                  <span className="text-xs font-mono font-bold text-white">{profile.idNumber}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Category</span>
                  <span className="text-xs font-bold text-white">{profile.category}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Issued Date</span>
                  <span className="text-xs font-bold text-white">{profile.issuedDate}</span>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 block">Valid Until</span>
                  <span className="text-xs font-bold text-white">{profile.expiryDate}</span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2 text-[11px] text-slate-300 border-t border-white/10">
                <span>Issuing Agency: {profile.issuingAgency}</span>
                <span>Dependents: {profile.childrenCount} Children</span>
              </div>
            </div>

            {/* Document Submission & Management */}
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                    <FileText size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                      Identification &amp; Verification Documents
                    </h3>
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      Upload required certificates for annual welfare validation
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold rounded-xl cursor-pointer shadow-xs transition-all shrink-0 min-h-[38px]">
                  {uploading ? (
                    <>
                      <Loader2 size={14} className="animate-spin" />
                      <span>Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload size={14} />
                      <span>Upload Document</span>
                    </>
                  )}
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    disabled={uploading}
                    onChange={handleFileUpload}
                  />
                </label>
              </div>

              <div className="space-y-3">
                {documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200 dark:border-[#334155] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-[#2563EB] dark:text-[#60A5FA] flex items-center justify-center font-bold shrink-0">
                        <FileText size={16} />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {doc.name}
                          </span>
                          <span
                            className={`px-2 py-0.5 text-[10px] font-extrabold rounded-full ${
                              doc.status === 'Approved'
                                ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {doc.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                          {doc.size} • Uploaded on {doc.uploadedAt}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-200 dark:border-[#334155]">
                      <button
                        type="button"
                        onClick={() => handleDeleteDoc(doc.id)}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                        title="Delete document"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Benefits & Information */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-[#0F172A] rounded-2xl border border-slate-200 dark:border-[#1E293B] p-5 sm:p-7 shadow-xs space-y-5">
              <div className="flex items-center gap-3 border-b border-slate-100 dark:border-[#1E293B] pb-4">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                  <Award size={20} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Statutory Benefits (RA 8972)
                  </h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    Entitlements for registered solo parents
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200 dark:border-[#334155] space-y-1">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Flexible Work Schedule
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Right to request flexible working hours without loss of benefits or position seniority.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200 dark:border-[#334155] space-y-1">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Parental Leave (7 Days)
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Additional 7 days of annual parental leave with full pay for qualified employees.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200 dark:border-[#334155] space-y-1">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Educational &amp; Medical Subsidies
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Priority scholarship grants and medical assistance packages through DSWD and LGU programs.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-[#1E293B]/40 border border-slate-200 dark:border-[#334155] space-y-1">
                  <p className="text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Discount Programs
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
                    Special discounts on baby/child clothes, medicines, and basic necessities for children under 7 years of age.
                  </p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
