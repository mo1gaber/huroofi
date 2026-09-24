import { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { supabase } from '../../lib/supabase';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Camera, CheckCircle, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  sessionDate: string;
}

type ScanState = 'idle' | 'scanning' | 'success' | 'error';

export function QrScannerModal({ open, onClose, groupId, sessionDate }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [lastStudent, setLastStudent] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState(false);
  const processingRef = useRef(false);

  const processQrCode = useCallback(async (studentId: string) => {
    if (processingRef.current) return;
    processingRef.current = true;
    setIsProcessing(true);

    try {
      // 1. Look up student name
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', studentId)
        .single();

      if (!profile || profile.role !== 'student') {
        setScanState('error');
        setLastStudent('هذا الكود غير صالح لطالب');
        setTimeout(() => { setScanState('scanning'); processingRef.current = false; setIsProcessing(false); }, 2000);
        return;
      }

      // 2. Find or create the attendance session for this group & date
      const { data: session, error: sessionError } = await supabase
        .from('attendance_sessions')
        .select('id')
        .eq('group_id', groupId)
        .eq('session_date', sessionDate)
        .maybeSingle();

      let sessionId = session?.id;

      if (!sessionId) {
        const { data: { user } } = await supabase.auth.getUser();
        const { data: newSession, error: createError } = await supabase
          .from('attendance_sessions')
          .insert({ group_id: groupId, session_date: sessionDate, teacher_id: user?.id })
          .select('id')
          .single();
        if (createError) throw createError;
        sessionId = newSession.id;
      }

      // 3. Upsert attendance record (mark as present)
      const { error: recordError } = await supabase
        .from('attendance_records')
        .upsert(
          { session_id: sessionId, student_id: studentId, status: 'present' },
          { onConflict: 'session_id,student_id' }
        );
      if (recordError) throw recordError;

      setScanState('success');
      setLastStudent(profile.full_name);
      toast.success(`✅ تم تسجيل حضور: ${profile.full_name}`);

      // Reset after 2.5s to allow scanning next student
      setTimeout(() => {
        setScanState('scanning');
        processingRef.current = false;
        setIsProcessing(false);
      }, 2500);

    } catch (err: any) {
      setScanState('error');
      setLastStudent(err.message || 'حدث خطأ غير متوقع');
      setTimeout(() => { setScanState('scanning'); processingRef.current = false; setIsProcessing(false); }, 2000);
    }
  }, [groupId, sessionDate]);

  useEffect(() => {
    if (!open || !videoRef.current) return;

    const reader = new BrowserMultiFormatReader();
    readerRef.current = reader;
    setScanState('scanning');
    processingRef.current = false;

    let stopped = false;

    // Prefer back camera
    reader.decodeFromConstraints({ video: { facingMode: 'environment' } }, videoRef.current, (result, err) => {
      if (result && !processingRef.current && !stopped) {
        processQrCode(result.getText());
      }
    }).catch((err) => {
      console.error('Camera Error:', err);
      if (!stopped) {
        setScanState('error');
        setLastStudent('فشل في تشغيل الكاميرا (تأكد من إعطاء الصلاحيات)');
      }
    });

    return () => {
      stopped = true;
      BrowserMultiFormatReader.releaseAllStreams();
      readerRef.current = null;
      setScanState('idle');
    };
  }, [open, processQrCode]);

  const handleClose = () => {
    BrowserMultiFormatReader.releaseAllStreams();
    setScanState('idle');
    processingRef.current = false;
    onClose();
  };

  return (
    <Modal open={open} onClose={handleClose} title="مسح باركود الحضور" size="sm">
      <div className="space-y-4">
        {!groupId && (
          <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-400 text-sm text-center">
            ⚠️ يجب اختيار مجموعة أولاً قبل مسح الباركود
          </div>
        )}

        {/* Camera Preview */}
        <div className="relative rounded-2xl overflow-hidden bg-black border-2 border-gray-700" style={{ aspectRatio: '4/3' }}>
          <video
            ref={videoRef}
            className="w-full h-full object-cover"
            muted
            autoPlay
            playsInline
          />

          {/* Scanning Frame Overlay */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="relative w-52 h-52">
              {/* Corner borders */}
              <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-red-500 rounded-tl-lg" />
              <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-red-500 rounded-tr-lg" />
              <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-red-500 rounded-bl-lg" />
              <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-red-500 rounded-br-lg" />
              {/* Scanning line animation */}
              <div className="absolute inset-x-2 top-0 h-0.5 bg-red-500/70 animate-bounce" style={{ animationDuration: '2s' }} />
            </div>
          </div>
        </div>

        {/* Status Message */}
        <div className={`flex items-center gap-3 p-4 rounded-xl border transition-all ${
          scanState === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' :
          scanState === 'error'   ? 'bg-red-500/10 border-red-500/40 text-red-400' :
          'bg-gray-800 border-gray-700 text-gray-400'
        }`}>
          {scanState === 'success' ? <CheckCircle className="h-6 w-6 shrink-0" /> :
           scanState === 'error'   ? <XCircle className="h-6 w-6 shrink-0" /> :
           <Camera className="h-6 w-6 shrink-0 animate-pulse" />}
          <div>
            {scanState === 'scanning' && <p className="font-medium">جاهز للمسح... وجّه الكاميرا نحو الباركود</p>}
            {scanState === 'success' && (
              <>
                <p className="font-bold">تم تسجيل الحضور! ✅</p>
                <p className="text-sm">{lastStudent}</p>
              </>
            )}
            {scanState === 'error' && (
              <>
                <p className="font-bold">حدث خطأ</p>
                <p className="text-sm">{lastStudent}</p>
              </>
            )}
          </div>
        </div>

        <Button variant="secondary" className="w-full" onClick={handleClose}>
          إغلاق الكاميرا
        </Button>
      </div>
    </Modal>
  );
}
