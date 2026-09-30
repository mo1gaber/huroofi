import { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { supabase } from '../../lib/supabase';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Camera, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import toast from 'react-hot-toast';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  sessionDate: string;
  onScanSuccess?: (studentId: string, studentName: string) => void;
}

type ScanState = 'idle' | 'requesting' | 'scanning' | 'success' | 'error' | 'no_permission';

export function QrScannerModal({ open, onClose, groupId, sessionDate, onScanSuccess }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const controlsRef = useRef<any>(null);
  const [scanState, setScanState] = useState<ScanState>('idle');
  const [lastStudent, setLastStudent] = useState<string>('');
  const processingRef = useRef(false);

  const stopCamera = useCallback(() => {
    controlsRef.current?.stop?.();
    controlsRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    readerRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  const processQrCode = useCallback(async (studentId: string) => {
    if (processingRef.current) return;
    processingRef.current = true;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', studentId)
        .single();

      if (!profile || profile.role !== 'student') {
        setScanState('error');
        setLastStudent('هذا الكود غير صالح لطالب');
        setTimeout(() => { setScanState('scanning'); processingRef.current = false; }, 2000);
        return;
      }

      const { data: session } = await supabase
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
          .select('id').single();
        if (createError) throw createError;
        sessionId = newSession.id;
      }

      const { error: recordError } = await supabase
        .from('attendance_records')
        .upsert(
          { session_id: sessionId, student_id: studentId, status: 'present' },
          { onConflict: 'session_id,student_id' }
        );
      if (recordError) throw recordError;

      setScanState('success');
      setLastStudent(profile.full_name);
      onScanSuccess?.(studentId, profile.full_name);
      toast.success(`✅ تم تسجيل حضور: ${profile.full_name}`);

      setTimeout(() => {
        setScanState('scanning');
        processingRef.current = false;
      }, 2500);

    } catch (err: any) {
      console.error('QR Attendance Error:', err);
      setScanState('error');
      let msg = err.message || 'حدث خطأ غير متوقع';
      if (msg.includes('row-level security') || msg.includes('violates') || msg.includes('new row')) {
        msg = 'خطأ في صلاحيات قاعدة البيانات (RLS) - يرجى تشغيل كود التصحيح في Supabase';
      }
      setLastStudent(msg);
      setTimeout(() => { setScanState('scanning'); processingRef.current = false; }, 3000);
    }
  }, [groupId, sessionDate]);

  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;
    setScanState('requesting');
    processingRef.current = false;

    try {
      // Request camera with back camera preference
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setScanState('scanning');

      const reader = new BrowserMultiFormatReader();
      readerRef.current = reader;

      // Use decodeFromStream for reliable mobile scanning
      reader.decodeFromStream(stream, videoRef.current, (result, err) => {
        if (result && !processingRef.current) {
          processQrCode(result.getText());
        }
      });

    } catch (err: any) {
      console.error('Camera error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setScanState('no_permission');
      } else {
        setScanState('error');
        setLastStudent('فشل تشغيل الكاميرا: ' + (err.message || 'خطأ غير معروف'));
      }
    }
  }, [processQrCode]);

  useEffect(() => {
    if (open) {
      startCamera();
    } else {
      stopCamera();
      setScanState('idle');
    }
    return () => stopCamera();
  }, [open, startCamera, stopCamera]);

  const handleClose = () => {
    stopCamera();
    setScanState('idle');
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
            playsInline
          />

          {/* Scanning Frame Overlay */}
          {scanState === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-52 h-52">
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-red-500 rounded-tl-lg" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-red-500 rounded-tr-lg" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-red-500 rounded-bl-lg" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-red-500 rounded-br-lg" />
                <div className="absolute inset-x-2 top-0 h-0.5 bg-red-500/70 animate-bounce" style={{ animationDuration: '2s' }} />
              </div>
            </div>
          )}

          {/* No Permission Overlay */}
          {scanState === 'no_permission' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-center p-6">
              <AlertTriangle className="h-12 w-12 text-amber-400 mb-3" />
              <p className="text-white font-bold mb-1">لا توجد صلاحية للكاميرا</p>
              <p className="text-gray-400 text-sm">اذهب لإعدادات المتصفح وأعطِ صلاحية الكاميرا ثم أعد المحاولة</p>
              <Button className="mt-4" onClick={startCamera}>إعادة المحاولة</Button>
            </div>
          )}

          {/* Requesting Permission Overlay */}
          {scanState === 'requesting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
              <Camera className="h-10 w-10 text-gray-400 animate-pulse mb-3" />
              <p className="text-gray-300 text-sm">جاري تشغيل الكاميرا...</p>
            </div>
          )}
        </div>

        {/* Status Message */}
        {(scanState === 'scanning' || scanState === 'success' || scanState === 'error') && (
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
        )}

        <Button variant="secondary" className="w-full" onClick={handleClose}>
          إغلاق الكاميرا
        </Button>
      </div>
    </Modal>
  );
}
