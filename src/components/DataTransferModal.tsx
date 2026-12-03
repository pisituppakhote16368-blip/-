import React, { useState, useRef } from 'react';
import {
  X,
  Download,
  Upload,
  Mail,
  FileJson,
  FileSpreadsheet,
  CheckCircle2,
  AlertTriangle,
  Copy,
  Check,
  Database,
  ArrowRightLeft,
} from 'lucide-react';
import { Equipment, BorrowRecord, QuotaPolicy } from '../types';
import { getTodayString } from '../utils/dateUtils';

interface DataTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  equipments: Equipment[];
  borrowRecords: BorrowRecord[];
  quotaPolicies: QuotaPolicy[];
  onImportBackup: (
    equipments: Equipment[],
    borrowRecords: BorrowRecord[],
    quotaPolicies: QuotaPolicy[],
    mode: 'replace' | 'merge'
  ) => Promise<void>;
}

interface BackupPayload {
  appName?: string;
  version?: number;
  exportedAt?: string;
  equipments: Equipment[];
  borrowRecords: BorrowRecord[];
  quotaPolicies?: QuotaPolicy[];
}

export const DataTransferModal: React.FC<DataTransferModalProps> = ({
  isOpen,
  onClose,
  equipments,
  borrowRecords,
  quotaPolicies,
  onImportBackup,
}) => {
  const [activeMode, setActiveMode] = useState<'export' | 'import'>('export');
  const [targetEmail, setTargetEmail] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  // Import states
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [parsedBackup, setParsedBackup] = useState<BackupPayload | null>(null);
  const [selectedFileName, setSelectedFileName] = useState<string>('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importStrategy, setImportStrategy] = useState<'replace' | 'merge'>('replace');
  const [isImporting, setIsImporting] = useState(false);

  if (!isOpen) return null;

  const totalUnits = equipments.reduce(
    (sum, eq) => sum + (Array.isArray(eq.units) ? eq.units.length : Number(eq.totalUnits) || 0),
    0
  );

  const buildBackupObject = (): BackupPayload => ({
    appName: 'ระบบยืมของ รพ.สต.ธาตุทอง',
    version: 1,
    exportedAt: new Date().toISOString(),
    equipments,
    borrowRecords,
    quotaPolicies,
  });

  const handleDownloadJson = () => {
    const payload = buildBackupObject();
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thatthong-backup-${getTodayString()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const escapeCsvField = (val: unknown): string => {
    const s = val === null || val === undefined ? '' : String(val);
    if (s.includes('"') || s.includes(',') || s.includes('\n') || s.includes('\r')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const handleDownloadCsv = () => {
    const headers = [
      'รหัสรายการ',
      'ชื่อผู้ป่วย/ผู้ยืม',
      'เลขบัตรประชาชน',
      'เบอร์โทรศัพท์',
      'หมู่บ้าน',
      'ที่อยู่',
      'อุปกรณ์',
      'คัน/ชิ้นที่',
      'เลขครุภัณฑ์',
      'วันที่ยืม',
      'โควต้า(วัน)',
      'กำหนดคืน',
      'วันที่คืนจริง',
      'สถานะ',
      'ผู้ให้ยืม',
      'ผู้รับคืน',
      'หมายเหตุ',
    ];

    const rows = borrowRecords.map((r) => [
      r.id,
      r.patientName,
      r.patientIdCard,
      r.patientPhone,
      r.village || '',
      r.patientAddress,
      r.equipmentName,
      r.unitNumber,
      r.assetCode,
      r.borrowDate,
      r.quotaDays,
      r.dueDate,
      r.returnDate || '',
      r.status === 'returned' ? 'คืนแล้ว' : r.status === 'overdue' ? 'เกินกำหนด' : 'กำลังยืม',
      r.lenderStaff,
      r.receiverStaff || '',
      r.remarks || '',
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => escapeCsvField(cell)).join(','))
        .join('\r\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `thatthong-borrow-records-${getTodayString()}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleCopyJson = async () => {
    try {
      const jsonString = JSON.stringify(buildBackupObject(), null, 2);
      await navigator.clipboard.writeText(jsonString);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      setImportError('เบราว์เซอร์ไม่อนุญาตให้คัดลอกอัตโนมัติ กรุณาใช้ปุ่มดาวน์โหลดไฟล์ .json แทน');
    }
  };

  const handleOpenEmailDraft = () => {
    const subject = encodeURIComponent(
      `สำรองข้อมูล ระบบยืมของ รพ.สต.ธาตุทอง (${getTodayString()})`
    );
    const body = encodeURIComponent(
      `ไฟล์สำรองข้อมูลระบบยืม-คืนกายอุปกรณ์ รพ.สต.บ้านธาตุทอง\n` +
        `วันที่ส่งออก: ${getTodayString()}\n` +
        `- รายการครุภัณฑ์: ${equipments.length} ประเภท (${totalUnits} ชิ้น)\n` +
        `- ประวัติการยืม-คืน: ${borrowRecords.length} รายการ\n\n` +
        `** โปรดแนบไฟล์ thatthong-backup-${getTodayString()}.json ที่ดาวน์โหลดไว้ในอีเมลฉบับนี้ก่อนกดส่ง **`
    );
    const recipient = encodeURIComponent(targetEmail.trim());
    const link = document.createElement('a');
    link.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
    link.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    setParsedBackup(null);
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const raw = String(event.target?.result || '');
        const json = JSON.parse(raw) as BackupPayload;
        if (!json || !Array.isArray(json.equipments) || !Array.isArray(json.borrowRecords)) {
          setImportError(
            'โครงสร้างไฟล์ไม่ถูกต้อง กรุณาเลือกไฟล์ .json ที่ส่งออกจากระบบยืมของ รพ.สต.ธาตุทอง เท่านั้น'
          );
          return;
        }
        setParsedBackup(json);
      } catch {
        setImportError('ไม่สามารถอ่านไฟล์ JSON นี้ได้ กรุณาตรวจสอบว่าไฟล์ไม่เสียหาย');
      }
    };
    reader.readAsText(file, 'utf-8');
  };

  const handleConfirmImport = async () => {
    if (!parsedBackup) return;
    setIsImporting(true);
    setImportError(null);
    try {
      await onImportBackup(
        parsedBackup.equipments,
        parsedBackup.borrowRecords,
        Array.isArray(parsedBackup.quotaPolicies) && parsedBackup.quotaPolicies.length > 0
          ? parsedBackup.quotaPolicies
          : quotaPolicies,
        importStrategy
      );
      setParsedBackup(null);
      setSelectedFileName('');
      onClose();
    } catch {
      setImportError('เกิดข้อผิดพลาดระหว่างนำเข้าข้อมูล กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsImporting(false);
    }
  };

  const importedUnitsCount = parsedBackup
    ? parsedBackup.equipments.reduce(
        (sum, eq) => sum + (Array.isArray(eq.units) ? eq.units.length : Number(eq.totalUnits) || 0),
        0
      )
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-2xl w-full my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-sky-50/70">
          <div className="flex items-center gap-2.5 text-sky-900 font-bold text-base">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shadow-xs">
              <ArrowRightLeft className="w-4 h-4" />
            </div>
            <div>
              <div className="leading-tight">สำรองและย้ายข้อมูลข้ามบัญชีอีเมล</div>
              <div className="text-[11px] font-normal text-sky-700">
                ส่งออกไฟล์ข้อมูลครุภัณฑ์และประวัติการยืมเพื่อนำไปใช้ต่อในบัญชีใหม่
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-white/80 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-4 border-b border-slate-100 flex gap-2 bg-slate-50/50">
          <button
            type="button"
            onClick={() => {
              setActiveMode('export');
              setImportError(null);
            }}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeMode === 'export'
                ? 'border-sky-600 text-sky-800 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Download className="w-4 h-4" />
            <span>ส่งออกข้อมูล (จากบัญชีเดิม)</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveMode('import');
              setImportError(null);
            }}
            className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-t-xl border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
              activeMode === 'import'
                ? 'border-teal-600 text-teal-800 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>นำเข้าข้อมูล (เข้าบัญชีใหม่)</span>
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {activeMode === 'export' ? (
            <>
              {/* Current Data Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Database className="w-5 h-5 text-sky-600 shrink-0" />
                  <div>
                    <div className="text-xs font-bold text-slate-800">
                      ข้อมูลปัจจุบันพร้อมส่งออก
                    </div>
                    <div className="text-xs text-slate-600 mt-0.5">
                      ครุภัณฑ์ <strong>{equipments.length}</strong> ประเภท (<strong>{totalUnits}</strong> ชิ้น) · ประวัติการยืม-คืน <strong>{borrowRecords.length}</strong> รายการ
                    </div>
                  </div>
                </div>
              </div>

              {/* Primary Export Actions */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={handleDownloadJson}
                  className="p-4 rounded-xl border-2 border-sky-200 bg-sky-50/70 hover:bg-sky-100/70 text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-lg bg-sky-600 text-white">
                      <FileJson className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-bold text-sky-700 bg-white px-2 py-0.5 rounded-full border border-sky-200">
                      แนะนำสำหรับย้ายอีเมล
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 mt-3 group-hover:text-sky-800">
                    ดาวน์โหลดไฟล์สำรองข้อมูล (.json)
                  </div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                    เก็บครบทุกอย่าง ทั้งรายการครุภัณฑ์ เลขทะเบียนรายชิ้น รูปภาพ และประวัติผู้ยืมทั้งหมด
                  </div>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadCsv}
                  className="p-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-left transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="p-2 rounded-lg bg-emerald-600 text-white">
                      <FileSpreadsheet className="w-5 h-5" />
                    </span>
                    <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      เปิดใน Excel / Sheets
                    </span>
                  </div>
                  <div className="font-bold text-sm text-slate-900 mt-3 group-hover:text-emerald-800">
                    ส่งออกรายชื่อผู้ยืม (.csv)
                  </div>
                  <div className="text-xs text-slate-600 mt-1 leading-relaxed">
                    สำหรับเปิดดูตารางรายชื่อผู้ยืม-คืนในโปรแกรม Excel หรือเก็บสำรองใน Google Sheets
                  </div>
                </button>
              </div>

              {/* Send to New Email Helper */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-white">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Mail className="w-4 h-4 text-sky-600" />
                  <span>ส่งไฟล์สำรองไปยังอีเมลใหม่</span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={targetEmail}
                    onChange={(e) => setTargetEmail(e.target.value)}
                    placeholder="กรอกอีเมลใหม่ เช่น example@gmail.com (ไม่บังคับ)"
                    className="flex-1 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                  <button
                    type="button"
                    onClick={handleOpenEmailDraft}
                    className="px-4 py-2 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>เปิดเขียนอีเมล</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyJson}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
                  >
                    {copiedJson ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                        <span className="text-emerald-700">คัดลอกแล้ว</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>คัดลอกข้อมูล</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  * หลังกด "ดาวน์โหลดไฟล์สำรองข้อมูล (.json)" แล้ว ให้แนบไฟล์ <code className="bg-slate-100 px-1 rounded">.json</code> ที่ดาวน์โหลดไปในอีเมลหรืออัปโหลดเก็บไว้ใน Google Drive ของอีเมลใหม่
                </p>
              </div>

              {/* 4-step migration guide */}
              <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-1.5">
                <div className="font-bold text-amber-900">ขั้นตอนการย้ายข้อมูลไปใช้อีเมลใหม่:</div>
                <ol className="list-decimal list-inside space-y-1 text-amber-900/90 leading-relaxed">
                  <li>กดปุ่ม <strong>"ดาวน์โหลดไฟล์สำรองข้อมูล (.json)"</strong> ด้านบนเก็บไว้ในเครื่อง หรือส่งเข้าอีเมลใหม่</li>
                  <li>นำโค้ดของแอปไปเปิดในอีเมลใหม่ และเชื่อมต่อฐานข้อมูล Firebase ในบัญชีใหม่ให้เรียบร้อย</li>
                  <li>เปิดแอปในบัญชีใหม่ กดปุ่ม <strong>"สำรอง/ย้ายข้อมูล"</strong> แล้วสลับมาที่แท็บ <strong>"นำเข้าข้อมูล (เข้าบัญชีใหม่)"</strong></li>
                  <li>เลือกไฟล์ <code className="bg-amber-100 px-1 rounded">.json</code> ที่บันทึกไว้แล้วกดยืนยัน ข้อมูลทั้งหมดจะถูกกู้คืนทันที</li>
                </ol>
              </div>
            </>
          ) : (
            <>
              {/* Import File Picker */}
              <div className="border-2 border-dashed border-slate-300 hover:border-teal-400 rounded-xl p-6 text-center bg-slate-50/60 transition-colors">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <FileJson className="w-10 h-10 text-teal-600 mx-auto mb-2" />
                <div className="text-sm font-bold text-slate-800">
                  {selectedFileName ? `เลือกไฟล์แล้ว: ${selectedFileName}` : 'เลือกไฟล์สำรองข้อมูล (.json)'}
                </div>
                <p className="text-xs text-slate-500 mt-1 mb-4">
                  ใช้ไฟล์ที่ส่งออกจากปุ่ม "ดาวน์โหลดไฟล์สำรองข้อมูล (.json)" ในบัญชีเดิม
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 bg-white hover:bg-teal-50 text-teal-800 border border-teal-300 text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Upload className="w-4 h-4" />
                  <span>{selectedFileName ? 'เปลี่ยนไฟล์' : 'เลือกไฟล์จากเครื่อง'}</span>
                </button>
              </div>

              {importError && (
                <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{importError}</span>
                </div>
              )}

              {parsedBackup && (
                <div className="bg-teal-50/70 border border-teal-200 rounded-xl p-4 space-y-3">
                  <div className="flex items-center gap-2 text-teal-900 font-bold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-teal-600" />
                    <span>ตรวจสอบไฟล์สำรองเรียบร้อย</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                      <div className="text-slate-500">ประเภทครุภัณฑ์</div>
                      <div className="font-bold text-slate-900 text-base tabular-nums">
                        {parsedBackup.equipments.length}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-teal-100">
                      <div className="text-slate-500">จำนวนชิ้นทั้งหมด</div>
                      <div className="font-bold text-slate-900 text-base tabular-nums">
                        {importedUnitsCount}
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-teal-100 col-span-2 sm:col-span-1">
                      <div className="text-slate-500">ประวัติการยืม-คืน</div>
                      <div className="font-bold text-slate-900 text-base tabular-nums">
                        {parsedBackup.borrowRecords.length}
                      </div>
                    </div>
                  </div>

                  {/* Import Mode */}
                  <div className="space-y-2 pt-1">
                    <div className="text-xs font-semibold text-slate-700">รูปแบบการนำเข้า:</div>
                    <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer bg-white p-2.5 rounded-lg border border-teal-200">
                      <input
                        type="radio"
                        name="importStrategy"
                        checked={importStrategy === 'replace'}
                        onChange={() => setImportStrategy('replace')}
                        className="mt-0.5"
                      />
                      <div>
                        <span className="font-bold text-slate-900">แทนที่ข้อมูลเดิมทั้งหมด (แนะนำสำหรับบัญชีใหม่)</span>
                        <span className="block text-[11px] text-slate-500">
                          ล้างข้อมูลตัวอย่างเริ่มต้นในบัญชีใหม่แล้วกู้คืนข้อมูลจากไฟล์สำรองทั้งหมด
                        </span>
                      </div>
                    </label>
                    <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer bg-white p-2.5 rounded-lg border border-slate-200">
                      <input
                        type="radio"
                        name="importStrategy"
                        checked={importStrategy === 'merge'}
                        onChange={() => setImportStrategy('merge')}
                        className="mt-0.5"
                      />
                      <div>
                        <span className="font-bold text-slate-900">ผสานรวมข้อมูลเพิ่มเติม</span>
                        <span className="block text-[11px] text-slate-500">
                          เก็บข้อมูลที่มีอยู่แล้วไว้ และเพิ่มหรืออัปเดตรายการจากไฟล์สำรองเข้าไป
                        </span>
                      </div>
                    </label>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      disabled={isImporting}
                      onClick={handleConfirmImport}
                      className="px-5 py-2.5 bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-semibold rounded-lg shadow-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      <Upload className="w-4 h-4" />
                      <span>{isImporting ? 'กำลังนำเข้าข้อมูล...' : 'ยืนยันนำเข้าข้อมูลเข้าสู่ระบบ'}</span>
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-lg cursor-pointer"
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
