import { useEffect, useRef, useState, useCallback } from 'react';
import { BrowserMultiFormatReader } from '@zxing/browser';
import { BarcodeFormat, DecodeHintType } from '@zxing/library';
import { supabase } from '../../lib/supabase';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Camera, CheckCircle, XCircle, AlertTriangle, Volume2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

interface QrScannerModalProps {
  open: boolean;
  onClose: () => void;
  groupId: string;
  sessionDate: string;
  sessionId?: string;
  onScanSuccess?: (studentId: string, studentName: string) => void;
  onSessionCreated?: (sessionId: string) => void;
}

type ScanState = 'idle' | 'requesting' | 'scanning' | 'success' | 'error' | 'no_permission';

// Play instant success sound
function playSuccessBeep() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime); // 880Hz (A5)
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.12);
  } catch (e) {
    // AudioContext blocked or not supported
  }
}

export function QrScannerModal({ open, onClose, groupId, sessionDate, sessionId, onScanSuccess, onSessionCreated }: QrScannerModalProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const readerRef = useRef<BrowserMultiFormatReader | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);

  const currentSessionIdRef = useRef<string | undefined>(sessionId);
  useEffect(() => {
    currentSessionIdRef.current = sessionId;
  }, [sessionId]);

  const [scanState, setScanState] = useState<ScanState>('idle');
  const [lastStudent, setLastStudent] = useState<string>('');
  const processingRef = useRef(false);
  const lastScannedIdRef = useRef<string>('');
  const lastScannedTimeRef = useRef<number>(0);

  const stopCamera = useCallback(() => {
    isRunningRef.current = false;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (readerRef.current) {
      try {
        (readerRef.current as any).stopContinuousDecode?.();
      } catch (e) {
        // ignore
      }
      readerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const processQrCode = useCallback(async (rawText: string) => {
    const studentId = rawText.trim();
    if (!studentId) return;

    // Prevent duplicate rapid scans of the SAME student within 3 seconds
    const now = Date.now();
    if (lastScannedIdRef.current === studentId && (now - lastScannedTimeRef.current) < 3000) {
      return;
    }

    if (processingRef.current) return;
    processingRef.current = true;
    lastScannedIdRef.current = studentId;
    lastScannedTimeRef.current = now;

    // Instant haptic and audio feedback
    playSuccessBeep();
    if (navigator.vibrate) {
      navigator.vibrate(80);
    }

    try {
      // 1. Fetch student profile
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', studentId)
        .single();

      if (!profile || profile.role !== 'student') {
        setScanState('error');
        setLastStudent('هذا الكود غير صالح لطالب');
        setTimeout(() => {
          setScanState('scanning');
          processingRef.current = false;
        }, 1500);
        return;
      }

      // 2. Find or create attendance session (deduplicated by groupId & sessionDate)
      let targetSessionId = currentSessionIdRef.current;
      if (!targetSessionId) {
        const { data: existingSessions } = await supabase
          .from('attendance_sessions')
          .select('id')
          .eq('group_id', groupId)
          .eq('session_date', sessionDate)
          .order('created_at', { ascending: false })
          .limit(1);

        if (existingSessions && existingSessions.length > 0) {
          targetSessionId = existingSessions[0].id;
          onSessionCreated?.(existingSessions[0].id);
        } else {
          const { data: { user } } = await supabase.auth.getUser();
          const { data: newSession, error: createError } = await supabase
            .from('attendance_sessions')
            .insert({
              group_id: groupId,
              session_date: sessionDate,
              teacher_id: user?.id,
              opened_at: new Date().toISOString(),
              saved_at: null,
            })
            .select('id')
            .single();
          if (createError) throw createError;
          targetSessionId = newSession.id;
          onSessionCreated?.(newSession.id);
        }
        currentSessionIdRef.current = targetSessionId;
      }

      // 3. Upsert attendance record
      const { error: recordError } = await supabase
        .from('attendance_records')
        .upsert(
          { session_id: targetSessionId, student_id: studentId, status: 'present' },
          { onConflict: 'session_id,student_id' }
        );
      if (recordError) throw recordError;

      // 4. Update UI
      setScanState('success');
      setLastStudent(profile.full_name);
      onScanSuccess?.(studentId, profile.full_name);
      toast.success(`✅ حاضر: ${profile.full_name}`);

      // Fast cooldown (1 second) so teacher can scan the next student right away
      setTimeout(() => {
        setScanState('scanning');
        processingRef.current = false;
      }, 1000);

    } catch (err: any) {
      console.error('QR Attendance Error:', err);
      setScanState('error');
      let msg = err.message || 'حدث خطأ غير متوقع';
      if (msg.includes('row-level security') || msg.includes('violates') || msg.includes('new row')) {
        msg = 'خطأ في صلاحيات قاعدة البيانات (RLS)';
      }
      setLastStudent(msg);
      setTimeout(() => {
        setScanState('scanning');
        processingRef.current = false;
      }, 2000);
    }
  }, [groupId, sessionDate, onScanSuccess]);

  const startCamera = useCallback(async () => {
    if (!videoRef.current) return;
    setScanState('requesting');
    processingRef.current = false;
    isRunningRef.current = true;

    try {
      // 1. Camera constraints optimized for mobile QR scanning
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 },
        },
        audio: false,
      });

      // 2. Enable continuous autofocus if supported by device
      const track = stream.getVideoTracks()[0];
      if (track) {
        const capabilities = (track.getCapabilities ? track.getCapabilities() : {}) as any;
        if (capabilities?.focusMode && capabilities.focusMode.includes('continuous')) {
          track.applyConstraints({
            advanced: [{ focusMode: 'continuous' } as any]
          }).catch(() => {});
        }
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setScanState('scanning');

      // 3. Check for Native Hardware-Accelerated BarcodeDetector (Chrome, Android, modern browsers)
      if ('BarcodeDetector' in window) {
        try {
          const barcodeDetector = new (window as any).BarcodeDetector({ formats: ['qr_code'] });

          const detectFrame = async () => {
            if (!isRunningRef.current || !videoRef.current) return;

            if (!processingRef.current && videoRef.current.readyState >= 2) {
              try {
                const barcodes = await barcodeDetector.detect(videoRef.current);
                if (barcodes && barcodes.length > 0) {
                  const code = barcodes[0].rawValue;
                  if (code) {
                    processQrCode(code);
                  }
                }
              } catch (e) {
                // Ignore transient frame decode errors
              }
            }

            if (isRunningRef.current) {
              animFrameRef.current = requestAnimationFrame(detectFrame);
            }
          };

          animFrameRef.current = requestAnimationFrame(detectFrame);
          return; // Native scanner is active and running at 60fps!
        } catch (nativeErr) {
          console.warn('Native BarcodeDetector failed, falling back to ZXing:', nativeErr);
        }
      }

      // 4. Fallback: Highly Optimized ZXing Scanner (QR-Only Hints)
      const hints = new Map();
      hints.set(DecodeHintType.POSSIBLE_FORMATS, [BarcodeFormat.QR_CODE]);
      hints.set(DecodeHintType.TRY_HARDER, false); // false avoids expensive multi-pass analysis per frame

      const reader = new BrowserMultiFormatReader(hints);
      readerRef.current = reader;

      reader.decodeFromStream(stream, videoRef.current, (result) => {
        if (result && !processingRef.current && isRunningRef.current) {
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
    <Modal open={open} onClose={handleClose} title="مسح باركود الحضور (سريع)" size="sm">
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

          {/* Laser Scanning Frame Overlay */}
          {scanState === 'scanning' && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="relative w-56 h-56">
                {/* 4 Corners */}
                <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-emerald-400 rounded-tl-xl shadow-sm shadow-emerald-400" />
                <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-emerald-400 rounded-tr-xl shadow-sm shadow-emerald-400" />
                <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-emerald-400 rounded-bl-xl shadow-sm shadow-emerald-400" />
                <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-emerald-400 rounded-br-xl shadow-sm shadow-emerald-400" />
                
                {/* Smooth Laser Scan Bar */}
                <div className="absolute inset-x-2 top-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent shadow-lg shadow-emerald-400/80 animate-bounce" style={{ animationDuration: '1.4s' }} />
              </div>

              {/* Instant Speed Badge */}
              <div className="absolute bottom-3 inset-x-0 flex justify-center">
                <span className="text-[10px] bg-black/70 backdrop-blur-sm text-emerald-400 border border-emerald-500/30 px-2.5 py-1 rounded-full font-mono flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> مسح فوري ذكي
                </span>
              </div>
            </div>
          )}

          {/* No Permission Overlay */}
          {scanState === 'no_permission' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/85 text-center p-6">
              <AlertTriangle className="h-12 w-12 text-amber-400 mb-3" />
              <p className="text-white font-bold mb-1">لا توجد صلاحية للكاميرا</p>
              <p className="text-gray-400 text-xs leading-relaxed">
                اذهب لإعدادات المتصفح وأعطِ صلاحية الكاميرا للموقع ثم اضغط إعادة المحاولة.
              </p>
              <Button className="mt-4" size="sm" onClick={startCamera}>إعادة المحاولة</Button>
            </div>
          )}

          {/* Requesting Permission Overlay */}
          {scanState === 'requesting' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80">
              <Camera className="h-10 w-10 text-gray-400 animate-pulse mb-3" />
              <p className="text-gray-300 text-sm">جاري تشغيل الكاميرا الفورية...</p>
            </div>
          )}
        </div>

        {/* Status Message */}
        {(scanState === 'scanning' || scanState === 'success' || scanState === 'error') && (
          <div className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
            scanState === 'success' ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400' :
            scanState === 'error'   ? 'bg-red-500/10 border-red-500/40 text-red-400' :
            'bg-gray-800/90 border-gray-700 text-gray-300'
          }`}>
            {scanState === 'success' ? <CheckCircle className="h-6 w-6 shrink-0 text-emerald-400" /> :
             scanState === 'error'   ? <XCircle className="h-6 w-6 shrink-0 text-red-400" /> :
             <Camera className="h-6 w-6 shrink-0 text-indigo-400 animate-pulse" />}
            <div className="min-w-0">
              {scanState === 'scanning' && (
                <div>
                  <p className="text-xs font-semibold text-gray-200">الكاميرا جاهزة للمسح الفوري</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">وجّه الكاميرا نحو باركود الطالب وسيتم التقاطه في أجزاء من الثانية.</p>
                </div>
              )}
              {scanState === 'success' && (
                <div>
                  <p className="font-bold text-emerald-400 text-sm">تم تسجيل الحضور بنجاح! ✅</p>
                  <p className="text-xs text-gray-200 truncate font-semibold">{lastStudent}</p>
                </div>
              )}
              {scanState === 'error' && (
                <div>
                  <p className="font-bold text-red-400 text-sm">تنبيه المسح</p>
                  <p className="text-xs text-gray-300 truncate">{lastStudent}</p>
                </div>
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
