import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Camera,
  CameraOff,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flashlight,
  FlashlightOff,
  ImageUp,
  ListOrdered,
  Presentation,
  RotateCcw,
  RotateCw,
  Shuffle,
  SwitchCamera,
  Trophy,
  Vibrate,
  Volume2,
  VolumeX,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  ANSWER_OPTIONS,
  type AnswerOption,
  type ClassRoster,
  type DetectedMarker,
  type Quiz,
  type RecordedResponse,
} from '../types';
import { drawCardToCanvas } from '../lib/markers';
import { MarkerDetector } from '../lib/vision';
import { playCelebrationChime, playScanChime } from '../lib/audio';
import { useLanguage, type Translations } from '../lib/i18n';
import { computeQuizStandings } from '../lib/quizStandings';
import { ConfettiBurst } from './ConfettiBurst';
import { KahootLeaderboardModal } from './KahootLeaderboardModal';
import { KahootPodiumModal } from './KahootPodiumModal';

type ScanMode = 'camera' | 'simulator' | 'photo';

interface VirtualCard {
  cardNumber: number;
  answer: AnswerOption;
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  tiltDeg: number; // slight natural hand tilt (-10..10)
}

interface LiveScannerViewProps {
  classes: ClassRoster[];
  quizzes: Quiz[];
  activeClass: ClassRoster | null;
  activeQuiz: Quiz | null;
  activeQuestionIndex: number;
  questionResponses: Record<number, RecordedResponse>;
  quizResponses?: Record<string, Record<number, RecordedResponse>>;
  onSelectClass: (id: string) => void;
  onSelectQuiz: (id: string) => void;
  onChangeQuestionIndex: (index: number) => void;
  onRecordResponse: (
    cardNumber: number,
    answer: AnswerOption,
    source: 'camera' | 'manual' | 'photo' | 'simulator'
  ) => void;
  onClearResponse: (cardNumber: number) => void;
  onClearQuestionResponses: () => void;
  onOpenReports: () => void;
  onOpenPresent: () => void;
}

const ANSWER_TO_ROT: Record<AnswerOption, number> = {
  A: 0,
  D: 90,
  C: 180,
  B: 270,
};

function drawArOverlays(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  detections: DetectedMarker[],
  studentMap: Map<number, string>,
  correctAnswer: AnswerOption | null,
  revealAnswer: boolean,
  tr: Translations
) {
  ctx.clearRect(0, 0, width, height);

  for (const det of detections) {
    const isCorrect = correctAnswer !== null && det.answer === correctAnswer;
    const strokeColor = revealAnswer
      ? isCorrect
        ? '#10b981' // emerald-500
        : '#ef4444' // red-500
      : '#f59e0b'; // amber-500

    const fillColor = revealAnswer
      ? isCorrect
        ? 'rgba(16, 185, 129, 0.18)'
        : 'rgba(239, 68, 68, 0.18)'
      : 'rgba(245, 158, 11, 0.16)';

    const badgeBg = revealAnswer
      ? isCorrect
        ? '#059669' // emerald-600
        : '#dc2626' // red-600
      : '#0f172a'; // slate-900

    const c = det.corners;

    // Shaded quad fill + perimeter border
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(c[0].x, c[0].y);
    ctx.lineTo(c[1].x, c[1].y);
    ctx.lineTo(c[2].x, c[2].y);
    ctx.lineTo(c[3].x, c[3].y);
    ctx.closePath();
    ctx.fillStyle = fillColor;
    ctx.fill();
    ctx.lineWidth = Math.max(3, width * 0.004);
    ctx.strokeStyle = strokeColor;
    ctx.stroke();

    // Highlighted UP edge strip (shows detected answer edge)
    const ta = c[det.topEdgeIndex];
    const tb = c[(det.topEdgeIndex + 1) % 4];
    ctx.beginPath();
    ctx.moveTo(ta.x, ta.y);
    ctx.lineTo(tb.x, tb.y);
    ctx.lineWidth = Math.max(5, width * 0.0075);
    ctx.strokeStyle = '#ffffff';
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineWidth = Math.max(3, width * 0.0042);
    ctx.strokeStyle = badgeBg;
    ctx.stroke();

    // Crisp corner dots
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.arc(c[i].x, c[i].y, Math.max(3.5, width * 0.0045), 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = strokeColor;
      ctx.stroke();
    }

    // Center label pill with Student Name + Answer + Correct/Incorrect glyph
    const cx = (c[0].x + c[1].x + c[2].x + c[3].x) * 0.25;
    const cy = (c[0].y + c[1].y + c[2].y + c[3].y) * 0.25;
    const studentName = studentMap.get(det.cardNumber);
    const shortName = studentName
      ? studentName.length > 15
        ? `${studentName.split(' ')[0]}`
        : studentName
      : `${tr.card} #${det.cardNumber}`;

    const glyph = revealAnswer ? (isCorrect ? '✓ ' : '✕ ') : '';
    const line1 = `${glyph}${shortName}`;
    const line2 = revealAnswer
      ? tr.arAnswerStatus(det.answer, isCorrect)
      : `${tr.card} #${String(det.cardNumber).padStart(2, '0')} · ${det.answer}`;

    const fontSize = Math.max(12, Math.min(18, Math.round(width * 0.018)));
    const subSize = Math.max(10, Math.round(fontSize * 0.78));

    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    const w1 = ctx.measureText(line1).width;
    ctx.font = `600 ${subSize}px "IBM Plex Mono", monospace`;
    const w2 = ctx.measureText(line2).width;
    const boxW = Math.max(w1, w2) + 22;
    const boxH = fontSize + subSize + 18;
    const bx = Math.max(6, Math.min(width - boxW - 6, cx - boxW / 2));
    const by = Math.max(6, Math.min(height - boxH - 6, cy - boxH / 2));

    // Rounded background plate
    const r = 8;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, r);
    ctx.fillStyle = badgeBg;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(line1, bx + boxW / 2, by + 6);

    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = `600 ${subSize}px "IBM Plex Mono", monospace`;
    ctx.fillText(line2, bx + boxW / 2, by + 6 + fontSize + 4);

    ctx.restore();
  }
}

export function LiveScannerView({
  classes,
  quizzes,
  activeClass,
  activeQuiz,
  activeQuestionIndex,
  questionResponses,
  quizResponses = {},
  onSelectClass,
  onSelectQuiz,
  onChangeQuestionIndex,
  onRecordResponse,
  onClearResponse,
  onClearQuestionResponses,
  onOpenReports,
  onOpenPresent,
}: LiveScannerViewProps) {
  const { t } = useLanguage();
  const [scanMode, setScanMode] = useState<ScanMode>('camera');
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);

  const [revealAnswer, setRevealAnswer] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [liveCount, setLiveCount] = useState(0);
  const [editingCard, setEditingCard] = useState<number | null>(null);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);
  const [showAllMissing, setShowAllMissing] = useState(false);
  const [lastScannedNotice, setLastScannedNotice] = useState<{ label: string; isCorrect: boolean | null } | null>(null);
  const [confettiKey, setConfettiKey] = useState(0);
  const celebratedQuestionRef = useRef<string | null>(null);
  const shownAutoBoardRef = useRef<string | null>(null);
  const autoBoardTimerRef = useRef<number | null>(null);
  const [showRoundBoard, setShowRoundBoard] = useState(false);
  const [showFinalPodium, setShowFinalPodium] = useState(false);

  // Camera hardware controls (torch + zoom with digital fallback)
  const [torchSupported, setTorchSupported] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [zoomSupported, setZoomSupported] = useState(false);
  const [zoomRange, setZoomRange] = useState<{ min: number; max: number; step: number }>({
    min: 1,
    max: 3,
    step: 0.1,
  });
  const [zoomLevel, setZoomLevel] = useState(1);

  // Virtual cards for interactive real-CV Test Simulator mode
  const [virtualCards, setVirtualCards] = useState<VirtualCard[]>(() => [
    { cardNumber: 1, answer: 'B', x: 0.2, y: 0.34, tiltDeg: -4 },
    { cardNumber: 2, answer: 'A', x: 0.5, y: 0.34, tiltDeg: 3 },
    { cardNumber: 3, answer: 'B', x: 0.8, y: 0.34, tiltDeg: -2 },
    { cardNumber: 4, answer: 'C', x: 0.34, y: 0.72, tiltDeg: 5 },
    { cardNumber: 5, answer: 'D', x: 0.66, y: 0.72, tiltDeg: -5 },
  ]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const photoCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const zoomCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectorRef = useRef<MarkerDetector | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Track recent detections to stabilize 1-bit corrected reads & avoid chime spam
  const lastRecordedRef = useRef<Map<number, { answer: AnswerOption; time: number }>>(new Map());
  const pendingConfirmRef = useRef<Map<number, { answer: AnswerOption; hits: number; lastSeen: number }>>(new Map());

  const currentQuestion =
    activeQuiz && activeQuiz.questions.length > 0
      ? activeQuiz.questions[Math.min(activeQuestionIndex, activeQuiz.questions.length - 1)]
      : null;

  const studentMap = useMemo(() => {
    const map = new Map<number, string>();
    activeClass?.students.forEach((s) => map.set(s.cardNumber, s.name));
    return map;
  }, [activeClass]);

  const studentsSorted = useMemo(
    () => [...(activeClass?.students ?? [])].sort((a, b) => a.cardNumber - b.cardNumber),
    [activeClass]
  );

  // Store refs for fast animation loop without re-subscribing
  const stateRef = useRef({
    currentQuestion,
    studentMap,
    revealAnswer,
    soundEnabled,
    hapticsEnabled,
    zoomSupported,
    zoomLevel,
    onRecordResponse,
    t,
  });
  stateRef.current = {
    currentQuestion,
    studentMap,
    revealAnswer,
    soundEnabled,
    hapticsEnabled,
    zoomSupported,
    zoomLevel,
    onRecordResponse,
    t,
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Clear chime stabilization cache when switching question
  useEffect(() => {
    lastRecordedRef.current.clear();
    pendingConfirmRef.current.clear();
  }, [currentQuestion?.id, activeClass?.id]);

  // Seed lastRecordedRef from existing questionResponses so chimes don't replay on mount
  useEffect(() => {
    const now = Date.now();
    Object.values(questionResponses).forEach((rec) => {
      if (!lastRecordedRef.current.has(rec.cardNumber)) {
        lastRecordedRef.current.set(rec.cardNumber, { answer: rec.answer, time: now });
      }
    });
  }, [questionResponses]);

  const processDetections = useCallback(
    (
      detections: DetectedMarker[],
      overlayW: number,
      overlayH: number,
      source: 'camera' | 'photo' | 'simulator'
    ) => {
      const {
        currentQuestion: q,
        studentMap: sMap,
        revealAnswer: rev,
        soundEnabled: snd,
        hapticsEnabled: hap,
        onRecordResponse: rec,
        t: tr,
      } = stateRef.current;

      setLiveCount(detections.length);

      const overlay = overlayCanvasRef.current;
      if (overlay) {
        if (overlay.width !== overlayW || overlay.height !== overlayH) {
          overlay.width = overlayW;
          overlay.height = overlayH;
        }
        const ctx = overlay.getContext('2d');
        if (ctx) {
          drawArOverlays(
            ctx,
            overlayW,
            overlayH,
            detections,
            sMap,
            q?.correctAnswer ?? null,
            rev,
            tr
          );
        }
      }

      if (!q) return;
      const now = Date.now();

      for (const det of detections) {
        let confirmed = det.hammingDistance === 0 || source === 'photo';
        if (!confirmed) {
          const pending = pendingConfirmRef.current.get(det.cardNumber);
          if (pending && pending.answer === det.answer && now - pending.lastSeen < 800) {
            pending.hits += 1;
            pending.lastSeen = now;
            if (pending.hits >= 2) confirmed = true;
          } else {
            pendingConfirmRef.current.set(det.cardNumber, {
              answer: det.answer,
              hits: 1,
              lastSeen: now,
            });
          }
        }

        if (!confirmed) continue;

        const prev = lastRecordedRef.current.get(det.cardNumber);
        const isChanged = !prev || prev.answer !== det.answer;
        if (isChanged) {
          lastRecordedRef.current.set(det.cardNumber, { answer: det.answer, time: now });
          rec(det.cardNumber, det.answer, source);
          if (source !== 'simulator') {
            const isCorrect = rev ? det.answer === q.correctAnswer : null;
            if (snd) {
              playScanChime(rev ? (isCorrect ? 'correct' : 'incorrect') : 'captured');
            }
            if (hap && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
              try {
                navigator.vibrate(isCorrect === false ? [25, 40, 25] : 35);
              } catch {
                // Ignore vibration failures
              }
            }
            const name = sMap.get(det.cardNumber) ?? `Card #${det.cardNumber}`;
            setLastScannedNotice({
              label: `${name} · ${det.answer}`,
              isCorrect,
            });
            if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
            toastTimerRef.current = window.setTimeout(() => setLastScannedNotice(null), 2000);
          }
        }
      }
    },
    []
  );

  // Manage camera stream lifecycle
  useEffect(() => {
    if (scanMode !== 'camera') {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      setCameraReady(false);
      return;
    }

    let cancelled = false;

    async function startCamera() {
      setCameraError(null);
      setCameraReady(false);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError(t.cameraErrUnsupported);
        return;
      }

      try {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((t) => t.stop());
        }

        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: { ideal: facingMode },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        setTorchOn(false);
        setZoomLevel(1);

        // Probe camera hardware capabilities (torch & zoom)
        const track = stream.getVideoTracks()[0];
        if (track && typeof track.getCapabilities === 'function') {
          const caps = track.getCapabilities() as MediaTrackCapabilities & {
            torch?: boolean;
            zoom?: { min: number; max: number; step?: number };
          };
          setTorchSupported(Boolean(caps.torch));
          if (caps.zoom && caps.zoom.max > caps.zoom.min) {
            setZoomSupported(true);
            setZoomRange({
              min: caps.zoom.min,
              max: Math.min(4, caps.zoom.max),
              step: caps.zoom.step ?? 0.1,
            });
          } else {
            setZoomSupported(false);
            setZoomRange({ min: 1, max: 3, step: 0.1 });
          }
        } else {
          setTorchSupported(false);
          setZoomSupported(false);
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play();
          if (!cancelled) setCameraReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          const msg =
            err instanceof DOMException && err.name === 'NotAllowedError'
              ? t.cameraErrDenied
              : t.cameraErrGeneric;
          setCameraError(msg);
        }
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      setTorchOn(false);
      setTorchSupported(false);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, [scanMode, facingMode]);

  async function handleToggleTorch() {
    const track = streamRef.current?.getVideoTracks()[0];
    if (!track) return;
    const next = !torchOn;
    try {
      await track.applyConstraints({
        advanced: [{ torch: next } as MediaTrackConstraintSet],
      });
      setTorchOn(next);
    } catch {
      setTorchSupported(false);
      setTorchOn(false);
    }
  }

  async function handleZoomChange(value: number) {
    setZoomLevel(value);
    if (zoomSupported) {
      const track = streamRef.current?.getVideoTracks()[0];
      if (track) {
        try {
          await track.applyConstraints({
            advanced: [{ zoom: value } as MediaTrackConstraintSet],
          });
        } catch {
          // Keep visual digital zoom fallback active
          setZoomSupported(false);
        }
      }
    }
  }

  // Real-time detection loop for Camera mode
  useEffect(() => {
    if (scanMode !== 'camera' || !cameraReady) return;
    if (!detectorRef.current) detectorRef.current = new MarkerDetector();

    let rafId = 0;
    let lastTick = 0;

    const tick = (ts: number) => {
      // Run detection ~18 fps to stay snappy & battery-friendly on mobile
      if (ts - lastTick >= 55) {
        lastTick = ts;
        const video = videoRef.current;
        if (video && video.readyState >= 2 && video.videoWidth > 0) {
          const vw = video.videoWidth;
          const vh = video.videoHeight;
          const { zoomSupported: hwZoom, zoomLevel: z } = stateRef.current;

          if (!hwZoom && z > 1.05) {
            if (!zoomCanvasRef.current) zoomCanvasRef.current = document.createElement('canvas');
            const zc = zoomCanvasRef.current;
            if (zc.width !== vw || zc.height !== vh) {
              zc.width = vw;
              zc.height = vh;
            }
            const zctx = zc.getContext('2d');
            if (zctx) {
              const sw = vw / z;
              const sh = vh / z;
              const sx = (vw - sw) * 0.5;
              const sy = (vh - sh) * 0.5;
              zctx.drawImage(video, sx, sy, sw, sh, 0, 0, vw, vh);
              const dets = detectorRef.current!.detect(zc, vw, vh, 640);
              processDetections(dets, vw, vh, 'camera');
            }
          } else {
            const dets = detectorRef.current!.detect(video, vw, vh, 640);
            processDetections(dets, vw, vh, 'camera');
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [scanMode, cameraReady, processDetections]);

  // Draw & scan Test Simulator canvas using the exact real MarkerDetector pipeline
  useEffect(() => {
    if (scanMode !== 'simulator') return;
    if (!detectorRef.current) detectorRef.current = new MarkerDetector();

    const canvas = simCanvasRef.current;
    if (!canvas) return;
    const W = 960;
    const H = 600;
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Draw subtle classroom desk/wall gradient backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#cbd5e1');
    bg.addColorStop(1, '#94a3b8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle soft grid simulating acoustic tiles / desks
    ctx.strokeStyle = 'rgba(255,255,255,0.2)';
    ctx.lineWidth = 1;
    for (let x = 80; x < W; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 80; y < H; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Draw each virtual printed card with realistic slight drop shadow and tilt
    const cardSize = 186;
    const offscreen = document.createElement('canvas');
    offscreen.width = cardSize;
    offscreen.height = cardSize;
    const octx = offscreen.getContext('2d');
    if (!octx) return;

    virtualCards.forEach((vc) => {
      octx.clearRect(0, 0, cardSize, cardSize);
      drawCardToCanvas(octx, vc.cardNumber, cardSize, {
        studentName: studentMap.get(vc.cardNumber),
        showCutBorder: true,
        rotationDeg: 0,
      });

      const cx = vc.x * W;
      const cy = vc.y * H;
      const rotRad = ((ANSWER_TO_ROT[vc.answer] + vc.tiltDeg) * Math.PI) / 180;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rotRad);
      ctx.shadowColor = 'rgba(15, 23, 42, 0.32)';
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(offscreen, -cardSize / 2, -cardSize / 2);
      ctx.restore();
    });

    // Run real CV detection on the rendered canvas!
    const dets = detectorRef.current.detect(canvas, W, H, 640);
    processDetections(dets, W, H, 'simulator');
  }, [scanMode, virtualCards, studentMap, revealAnswer, currentQuestion?.id, processDetections, t]);

  function handleRotateSimCard(index: number) {
    setVirtualCards((prev) =>
      prev.map((card, i) => {
        if (i !== index) return card;
        const nextIdx = (ANSWER_OPTIONS.indexOf(card.answer) + 1) % 4;
        return { ...card, answer: ANSWER_OPTIONS[nextIdx] };
      })
    );
  }

  function handleRandomizeSim() {
    setVirtualCards((prev) =>
      prev.map((card) => ({
        ...card,
        answer: ANSWER_OPTIONS[Math.floor(Math.random() * 4)],
        tiltDeg: Math.round((Math.random() - 0.5) * 14),
      }))
    );
  }

  function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!detectorRef.current) detectorRef.current = new MarkerDetector();

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = photoCanvasRef.current;
        if (!canvas) return;
        const maxW = 1280;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, w, h);

        const dets = detectorRef.current!.detect(canvas, w, h, 800);
        processDetections(dets, w, h, 'photo');
        setPhotoStatus(
          dets.length === 0
            ? t.photoNoCards
            : t.photoDetected(dets.length)
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  // Re-draw overlay if photo mode & reveal toggle changes
  useEffect(() => {
    if (scanMode !== 'photo') return;
    const canvas = photoCanvasRef.current;
    if (!canvas || canvas.width === 0 || !detectorRef.current) return;
    const dets = detectorRef.current.detect(canvas, canvas.width, canvas.height, 800);
    processDetections(dets, canvas.width, canvas.height, 'photo');
  }, [revealAnswer, scanMode, currentQuestion?.id, processDetections]);

  // Live distribution stats
  const distribution = useMemo(() => {
    const counts: Record<AnswerOption, number> = { A: 0, B: 0, C: 0, D: 0 };
    Object.values(questionResponses).forEach((rec) => {
      counts[rec.answer]++;
    });
    const total = counts.A + counts.B + counts.C + counts.D;
    const correctCount = currentQuestion ? counts[currentQuestion.correctAnswer] : 0;
    return { counts, total, correctCount };
  }, [questionResponses, currentQuestion]);

  const rosterCount = studentsSorted.length;
  const maxBar = Math.max(1, distribution.counts.A, distribution.counts.B, distribution.counts.C, distribution.counts.D);

  const isLastQuestion =
    Boolean(activeQuiz) &&
    activeQuiz!.questions.length > 0 &&
    activeQuestionIndex >= activeQuiz!.questions.length - 1;

  const roundStandings = useMemo(
    () => computeQuizStandings(activeClass, activeQuiz, quizResponses, activeQuestionIndex),
    [activeClass, activeQuiz, quizResponses, activeQuestionIndex]
  );

  const finalStandings = useMemo(
    () =>
      computeQuizStandings(
        activeClass,
        activeQuiz,
        quizResponses,
        Math.max(0, (activeQuiz?.questions.length ?? 1) - 1)
      ),
    [activeClass, activeQuiz, quizResponses]
  );

  // Clean up pending auto-leaderboard timer on unmount
  useEffect(() => {
    return () => {
      if (autoBoardTimerRef.current !== null) {
        window.clearTimeout(autoBoardTimerRef.current);
        autoBoardTimerRef.current = null;
      }
    };
  }, []);

  // Trigger confetti celebration + Kahoot-style leaderboard/podium once when 100% of students are scanned
  useEffect(() => {
    const qKey = `${activeClass?.id ?? ''}:${activeQuiz?.id ?? ''}:${currentQuestion?.id ?? ''}`;
    if (
      rosterCount > 0 &&
      distribution.total >= rosterCount &&
      celebratedQuestionRef.current !== qKey
    ) {
      celebratedQuestionRef.current = qKey;
      setConfettiKey((k) => k + 1);
      if (soundEnabled) playCelebrationChime();

      if (activeQuiz && shownAutoBoardRef.current !== qKey) {
        shownAutoBoardRef.current = qKey;
        if (autoBoardTimerRef.current !== null) {
          window.clearTimeout(autoBoardTimerRef.current);
        }
        autoBoardTimerRef.current = window.setTimeout(() => {
          autoBoardTimerRef.current = null;
          if (isLastQuestion) {
            setShowRoundBoard(false);
            setShowFinalPodium(true);
          } else {
            setShowFinalPodium(false);
            setShowRoundBoard(true);
          }
        }, 900);
      }
    }
  }, [
    activeClass?.id,
    activeQuiz,
    currentQuestion?.id,
    distribution.total,
    rosterCount,
    soundEnabled,
    isLastQuestion,
  ]);

  const optBarGradients: Record<AnswerOption, string> = {
    A: 'from-sky-400 to-blue-600',
    B: 'from-violet-400 to-purple-600',
    C: 'from-amber-400 to-orange-500',
    D: 'from-teal-400 to-emerald-600',
  };

  return (
    <div className="space-y-4">
      <ConfettiBurst triggerKey={confettiKey} count={48} />

      {/* Compact Quiz & Class Context Strip */}
      <div className="glass-surface-strong rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-0">
          <select
            value={activeClass?.id ?? ''}
            onChange={(e) => onSelectClass(e.target.value)}
            aria-label="Active class"
            className="min-h-[40px] max-w-[230px] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 truncate"
          >
            {classes.length === 0 && <option value="">{t.noClassesOption}</option>}
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={activeQuiz?.id ?? ''}
            onChange={(e) => onSelectQuiz(e.target.value)}
            aria-label={t.quizLabel}
            className="min-h-[40px] max-w-[260px] px-3 text-sm font-medium text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 truncate"
          >
            {quizzes.length === 0 && <option value="">{t.noQuizzesOption}</option>}
            {quizzes.map((q) => (
              <option key={q.id} value={q.id}>
                {q.classTag ? `${q.title} · ${q.classTag}` : q.title}
              </option>
            ))}
          </select>

          {activeQuiz && activeQuiz.questions.length > 0 && (
            <div className="inline-flex items-center border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 overflow-hidden shrink-0">
              <button
                type="button"
                onClick={() => onChangeQuestionIndex(Math.max(0, activeQuestionIndex - 1))}
                disabled={activeQuestionIndex === 0}
                aria-label={t.previous}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 text-xs font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100 whitespace-nowrap">
                Q{activeQuestionIndex + 1} / {activeQuiz.questions.length}
              </span>
              <button
                type="button"
                onClick={() =>
                  onChangeQuestionIndex(
                    Math.min(activeQuiz.questions.length - 1, activeQuestionIndex + 1)
                  )
                }
                disabled={activeQuestionIndex >= activeQuiz.questions.length - 1}
                aria-label={t.next}
                className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Scanner global toggles */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setRevealAnswer((v) => !v)}
            aria-pressed={revealAnswer}
            className={`inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              revealAnswer
                ? 'bg-emerald-600 border-emerald-600 text-white'
                : 'bg-white border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
            }`}
          >
            {revealAnswer ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            {revealAnswer ? t.answerRevealed : t.revealAnswer}
          </button>

          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            aria-label={soundEnabled ? 'Mute scan sound' : 'Enable scan sound'}
            title={soundEnabled ? 'Mute scan chime' : 'Enable scan chime'}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center border border-slate-200 dark:border-slate-700 rounded-lg bg-white hover:bg-slate-50 text-slate-700 dark:text-slate-200 cursor-pointer"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            type="button"
            onClick={() => setHapticsEnabled((v) => !v)}
            aria-label={hapticsEnabled ? 'Disable vibration feedback' : 'Enable vibration feedback'}
            title={hapticsEnabled ? 'Vibration ON' : 'Vibration OFF'}
            className={`min-h-[40px] min-w-[40px] flex items-center justify-center border rounded-lg transition-colors cursor-pointer ${
              hapticsEnabled
                ? 'border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-50 text-slate-700 dark:text-slate-200'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 text-slate-400'
            }`}
          >
            <Vibrate className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setShowFinalPodium(false);
              setShowRoundBoard(true);
            }}
            disabled={!activeQuiz || activeQuiz.questions.length === 0}
            className={`btn-3d inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-extrabold rounded-xl disabled:opacity-40 whitespace-nowrap cursor-pointer ${
              isLastQuestion ? 'btn-3d-glass' : 'btn-3d-amber'
            }`}
          >
            <ListOrdered className="w-4 h-4" />
            {t.kahootTop5Btn}
          </button>

          {isLastQuestion && (
            <button
              type="button"
              onClick={() => {
                setShowRoundBoard(false);
                setShowFinalPodium(true);
              }}
              disabled={!activeQuiz || activeQuiz.questions.length === 0}
              className="btn-3d btn-3d-amber inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-extrabold rounded-xl disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <Trophy className="w-4 h-4" />
              {t.kahootPodiumBtn}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenPresent}
            disabled={!activeQuiz || activeQuiz.questions.length === 0}
            className="btn-3d btn-3d-primary inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-bold rounded-xl disabled:opacity-40 whitespace-nowrap cursor-pointer"
          >
            <Presentation className="w-4 h-4" />
            {t.present}
          </button>

          <button
            type="button"
            onClick={onOpenReports}
            className="btn-3d btn-3d-glass inline-flex items-center gap-1.5 min-h-[40px] px-3.5 text-xs font-bold rounded-xl whitespace-nowrap cursor-pointer"
          >
            <BarChart3 className="w-4 h-4 text-amber-600" />
            {t.reportBtn}
          </button>
        </div>
      </div>

      {/* Main Split Layout: Camera/AR Stage (left) + Live Results Dashboard (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* Left: Live Scanner Viewport */}
        <section className="xl:col-span-8 space-y-3">
          {/* Source Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setScanMode('camera')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  scanMode === 'camera'
                    ? 'bg-white text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                {t.modeCamera}
              </button>
              <button
                type="button"
                onClick={() => setScanMode('simulator')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  scanMode === 'simulator'
                    ? 'bg-white text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                {t.modeSimulator}
              </button>
              <button
                type="button"
                onClick={() => setScanMode('photo')}
                className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  scanMode === 'photo'
                    ? 'bg-white text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:text-slate-100'
                }`}
              >
                <ImageUp className="w-3.5 h-3.5" />
                {t.modePhoto}
              </button>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 tabular-nums">
              <span>
                {t.inFrame} <strong className="text-slate-900 dark:text-slate-100 font-mono">{liveCount}</strong>
              </span>
              {scanMode === 'camera' && (
                <button
                  type="button"
                  onClick={() =>
                    setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
                  }
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-50 rounded-lg font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <SwitchCamera className="w-3.5 h-3.5" />
                  {facingMode === 'environment' ? t.camRear : t.camFront}
                </button>
              )}
              {scanMode === 'simulator' && (
                <button
                  type="button"
                  onClick={handleRandomizeSim}
                  className="inline-flex items-center gap-1 min-h-[36px] px-2.5 border border-slate-200 dark:border-slate-700 bg-white hover:bg-slate-50 rounded-lg font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  {t.shuffleCards}
                </button>
              )}
            </div>
          </div>

          {/* Viewport Container */}
          <div className="relative w-full bg-slate-900 rounded-2xl overflow-hidden border border-slate-800 aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center">
            {scanMode === 'camera' && (
              <>
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="w-full h-full object-contain transition-transform duration-150"
                  style={
                    !zoomSupported && zoomLevel > 1.05
                      ? { transform: `scale(${zoomLevel})`, transformOrigin: 'center center' }
                      : undefined
                  }
                />
                {!cameraReady && !cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-slate-200 p-6 text-center bg-slate-900/90">
                    <Camera className="w-8 h-8 text-sky-400" />
                    <p className="text-sm font-medium">{t.requestingCamera}</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      {t.requestingCameraSub}
                    </p>
                  </div>
                )}
                {cameraError && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 text-slate-100 p-6 text-center bg-slate-900">
                    <CameraOff className="w-9 h-9 text-amber-400" />
                    <div className="space-y-1 max-w-md">
                      <p className="text-sm font-semibold">{t.cameraUnavailable}</p>
                      <p className="text-xs text-slate-300 leading-relaxed">{cameraError}</p>
                    </div>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setScanMode('simulator')}
                        className="min-h-[42px] px-4 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        {t.trySimulator}
                      </button>
                      <button
                        type="button"
                        onClick={() => setScanMode('photo')}
                        className="min-h-[42px] px-4 border border-slate-600 hover:bg-slate-800 text-slate-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                      >
                        {t.uploadPhoto}
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}

            {scanMode === 'simulator' && (
              <canvas
                ref={simCanvasRef}
                className="w-full h-full object-contain"
              />
            )}

            {scanMode === 'photo' && (
              <>
                <canvas
                  ref={photoCanvasRef}
                  className="w-full h-full object-contain"
                />
                {!photoStatus && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center bg-slate-900 text-slate-200">
                    <ImageUp className="w-9 h-9 text-sky-400" />
                    <p className="text-sm font-semibold">{t.photoPromptTitle}</p>
                    <p className="text-xs text-slate-400 max-w-sm">
                      {t.photoPromptSub}
                    </p>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[42px] px-4 bg-sky-600 hover:bg-sky-500 text-white text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {t.chooseImage}
                    </button>
                  </div>
                )}
              </>
            )}

            {/* AR Overlay Canvas aligned strictly with source frame */}
            <canvas
              ref={overlayCanvasRef}
              className="pointer-events-none absolute inset-0 w-full h-full object-contain"
            />

            {/* Transient capture toast inside viewport */}
            {lastScannedNotice && (
              <div
                className={`pointer-events-none absolute bottom-3 left-3 px-3 py-1.5 rounded-lg text-xs font-semibold text-white shadow-lg flex items-center gap-1.5 ${
                  lastScannedNotice.isCorrect === true
                    ? 'bg-emerald-600'
                    : lastScannedNotice.isCorrect === false
                    ? 'bg-red-600'
                    : 'bg-slate-900/90'
                }`}
              >
                {lastScannedNotice.isCorrect === true && <Check className="w-3.5 h-3.5" />}
                {lastScannedNotice.isCorrect === false && <X className="w-3.5 h-3.5" />}
                <span>{t.recordedToast(lastScannedNotice.label)}</span>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          {/* Camera Hardware Controls: Torch & Zoom Slider */}
          {scanMode === 'camera' && cameraReady && (
            <div className="bg-white border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-2.5 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5 flex-1 min-w-[180px]">
                <ZoomIn className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
                <label htmlFor="scanner-zoom" className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                  {t.zoomLabel}
                </label>
                <input
                  id="scanner-zoom"
                  type="range"
                  min={zoomRange.min}
                  max={zoomRange.max}
                  step={zoomRange.step}
                  value={zoomLevel}
                  onChange={(e) => void handleZoomChange(Number(e.target.value))}
                  className="flex-1 accent-sky-700 cursor-pointer"
                />
                <span className="text-xs font-mono font-semibold tabular-nums text-slate-800 dark:text-slate-100 w-9 text-right">
                  {zoomLevel.toFixed(1)}×
                </span>
                {zoomLevel > zoomRange.min && (
                  <button
                    type="button"
                    onClick={() => void handleZoomChange(zoomRange.min)}
                    className="text-xs font-medium text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {t.reset}
                  </button>
                )}
              </div>

              {torchSupported && (
                <button
                  type="button"
                  onClick={() => void handleToggleTorch()}
                  aria-pressed={torchOn}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 rounded-lg border text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    torchOn
                      ? 'bg-amber-500 border-amber-500 text-white'
                      : 'bg-white border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {torchOn ? <Flashlight className="w-4 h-4" /> : <FlashlightOff className="w-4 h-4" />}
                  {torchOn ? t.flashOn : t.flashlight}
                </button>
              )}
            </div>
          )}

          {/* Missing / Unscanned Students Tracker Strip */}
          {studentsSorted.length > 0 && (() => {
            const missing = studentsSorted.filter((s) => !questionResponses[s.cardNumber]);
            if (missing.length === 0) {
              return (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-emerald-800">
                  <Check className="w-4 h-4 shrink-0" />
                  {t.allScannedBanner(studentsSorted.length)}
                </div>
              );
            }
            const shown = showAllMissing ? missing : missing.slice(0, 6);
            const remaining = missing.length - shown.length;
            return (
              <div className="bg-white border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs">
                  <span className="font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {t.missingLabel(missing.length)}
                  </span>
                  <span className="text-slate-600 dark:text-slate-300">
                    {shown.map((s, idx) => (
                      <span key={s.id}>
                        <span className="font-mono text-slate-500 dark:text-slate-400">#{String(s.cardNumber).padStart(2, '0')}</span>{' '}
                        {s.name.split(' ')[0]}
                        {idx < shown.length - 1 ? ', ' : ''}
                      </span>
                    ))}
                    {remaining > 0 && (
                      <span className="text-slate-400"> {t.moreCount(remaining)}</span>
                    )}
                  </span>
                </div>
                {missing.length > 6 && (
                  <button
                    type="button"
                    onClick={() => setShowAllMissing((v) => !v)}
                    className="text-xs font-semibold text-sky-700 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    {showAllMissing ? t.showLess : t.showAll}
                  </button>
                )}
              </div>
            );
          })()}

          {/* Contextual Controls beneath Viewport */}
          {scanMode === 'simulator' && (
            <div className="bg-white border border-slate-200 dark:border-slate-700 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {t.simBenchNote}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {virtualCards.map((vc, idx) => {
                  const name = studentMap.get(vc.cardNumber)?.split(' ')[0] ?? `${t.card} #${vc.cardNumber}`;
                  return (
                    <button
                      key={vc.cardNumber}
                      type="button"
                      onClick={() => handleRotateSimCard(idx)}
                      className="flex items-center justify-between gap-2 min-h-[42px] px-3 bg-slate-50 hover:bg-sky-50 border border-slate-200 dark:border-slate-700 hover:border-sky-300 rounded-lg text-xs font-medium text-slate-800 dark:text-slate-100 transition-colors cursor-pointer"
                    >
                      <span className="truncate">
                        #{vc.cardNumber} {name}
                      </span>
                      <span className="font-mono font-bold text-sky-700 shrink-0">
                        {vc.answer}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {scanMode === 'photo' && photoStatus && (
            <div className="bg-white border border-slate-200 dark:border-slate-700 rounded-xl p-3.5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-700 dark:text-slate-200">{photoStatus}</p>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg cursor-pointer"
              >
                {t.uploadAnotherPhoto}
              </button>
            </div>
          )}

          {/* Active Question Card */}
          {currentQuestion ? (
            <div className="glass-surface-strong rounded-3xl p-5 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{t.questionOf(activeQuestionIndex + 1, activeQuiz?.questions.length ?? 0)}</span>
                    {activeQuiz?.classTag && (
                      <>
                        <span aria-hidden="true" className="opacity-50">·</span>
                        <span className="text-indigo-700 dark:text-indigo-300 font-semibold">
                          {activeQuiz.classTag}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {currentQuestion.prompt || t.untitledQuestion}
                  </h2>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {ANSWER_OPTIONS.map((opt) => {
                  const isCorrect = revealAnswer && currentQuestion.correctAnswer === opt;
                  return (
                    <div
                      key={opt}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg border text-sm ${
                        isCorrect
                          ? 'border-emerald-500 bg-emerald-50/70 text-emerald-950'
                          : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 text-slate-800 dark:text-slate-100'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md font-mono font-bold text-xs flex items-center justify-center shrink-0 ${
                          isCorrect
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
                        }`}
                      >
                        {isCorrect ? <Check className="w-4 h-4" /> : opt}
                      </span>
                      <span className="flex-1 min-w-0 truncate">
                        {currentQuestion.options[opt] || t.optionPlaceholder(opt)}
                      </span>
                      {isCorrect && (
                        <span className="text-[11px] font-semibold text-emerald-700 whitespace-nowrap shrink-0">
                          {t.correct}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 dark:border-slate-700 rounded-xl p-5 text-sm text-slate-600 dark:text-slate-300">
              {t.selectQuizWithQuestion}
            </div>
          )}
        </section>

        {/* Right: Live Results Dashboard Sidebar */}
        <aside className="xl:col-span-4 space-y-4">
          {/* Live A/B/C/D Bar Chart */}
          <div className="glass-surface-strong rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  {t.liveResponsesTitle}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  {t.scannedCountLine(distribution.total, rosterCount || '—')}
                  {revealAnswer && distribution.total > 0 && (
                    <>
                      <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                      <span className="text-emerald-700 font-semibold">
                        {t.pctCorrect(Math.round((distribution.correctCount / distribution.total) * 100))}
                      </span>
                    </>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={onClearQuestionResponses}
                disabled={distribution.total === 0}
                title="Clear answers for this question"
                className="inline-flex items-center gap-1 min-h-[34px] px-2.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-red-600 hover:bg-red-50 disabled:opacity-30 rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.reset}
              </button>
            </div>

            <div className="space-y-3">
              {ANSWER_OPTIONS.map((opt) => {
                const count = distribution.counts[opt];
                const pct = distribution.total > 0 ? Math.round((count / distribution.total) * 100) : 0;
                const widthPct = distribution.total > 0 ? Math.round((count / maxBar) * 100) : 0;
                const isCorrect = revealAnswer && currentQuestion?.correctAnswer === opt;
                const barGradient = isCorrect
                  ? 'from-emerald-400 to-teal-500'
                  : revealAnswer
                  ? 'from-slate-300 to-slate-400'
                  : optBarGradients[opt];

                return (
                  <div key={opt} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        {opt}
                        {isCorrect && (
                          <span className="inline-flex items-center gap-0.5 text-emerald-700 font-sans font-semibold text-[11px]">
                            <Check className="w-3 h-3" />
                            {t.correct}
                          </span>
                        )}
                      </span>
                      <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                        {count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-3.5 w-full bg-slate-900/10 rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-200 bg-gradient-to-r ${barGradient}`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Student Scan Roster Checklist */}
          <div className="glass-surface-strong rounded-3xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                {t.classChecklistTitle}
              </h2>
              <span className="text-xs text-slate-500 dark:text-slate-400">{t.tapToEdit}</span>
            </div>

            {studentsSorted.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">
                {t.noStudentsInRoster}
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2 max-h-[360px] overflow-y-auto pr-0.5">
                {studentsSorted.map((stu) => {
                  const rec = questionResponses[stu.cardNumber];
                  const isCorrect =
                    rec && currentQuestion ? rec.answer === currentQuestion.correctAnswer : false;

                  let cardClasses =
                    'bg-slate-50 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300';
                  if (rec && !revealAnswer) {
                    cardClasses = 'bg-amber-50 border-amber-300 text-amber-950';
                  } else if (rec && revealAnswer && isCorrect) {
                    cardClasses = 'bg-emerald-50 border-emerald-400 text-emerald-950';
                  } else if (rec && revealAnswer && !isCorrect) {
                    cardClasses = 'bg-red-50 border-red-300 text-red-950';
                  }

                  return (
                    <div key={stu.id} className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingCard((cur) => (cur === stu.cardNumber ? null : stu.cardNumber))
                        }
                        className={`w-full min-h-[44px] px-2.5 py-2 border rounded-lg flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${cardClasses}`}
                      >
                        <span className="min-w-0">
                          <span className="block text-[10px] font-mono tabular-nums opacity-70 leading-none mb-0.5">
                            #{String(stu.cardNumber).padStart(2, '0')}
                          </span>
                          <span className="block text-xs font-semibold truncate">
                            {stu.name}
                          </span>
                        </span>
                        <span className="font-mono font-bold text-xs shrink-0 flex items-center gap-0.5">
                          {rec ? (
                            <>
                              {revealAnswer &&
                                (isCorrect ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                                ) : (
                                  <X className="w-3.5 h-3.5 text-red-700" />
                                ))}
                              <span>{rec.answer}</span>
                            </>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </span>
                      </button>

                      {editingCard === stu.cardNumber && (
                        <div className="mt-1 p-1.5 bg-white dark:bg-slate-800 border border-slate-300 rounded-lg shadow-md flex items-center gap-1 z-10 relative">
                          {ANSWER_OPTIONS.map((opt) => (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                onRecordResponse(stu.cardNumber, opt, 'manual');
                                if (soundEnabled && currentQuestion) {
                                  playScanChime(
                                    revealAnswer
                                      ? opt === currentQuestion.correctAnswer
                                        ? 'correct'
                                        : 'incorrect'
                                      : 'captured'
                                  );
                                }
                                setEditingCard(null);
                              }}
                              className={`flex-1 min-h-[34px] rounded text-xs font-mono font-bold cursor-pointer ${
                                rec?.answer === opt
                                  ? 'bg-slate-900 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-800 dark:text-slate-100'
                              }`}
                            >
                              {opt}
                            </button>
                          ))}
                          {rec && (
                            <button
                              type="button"
                              onClick={() => {
                                onClearResponse(stu.cardNumber);
                                setEditingCard(null);
                              }}
                              aria-label="Clear answer"
                              className="min-h-[34px] min-w-[30px] flex items-center justify-center rounded text-slate-500 dark:text-slate-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {showRoundBoard && activeQuiz && (
        <KahootLeaderboardModal
          classTitle={activeClass?.name}
          quizTitle={activeQuiz.title}
          questionNumber={activeQuestionIndex + 1}
          totalQuestions={activeQuiz.questions.length}
          standings={roundStandings}
          isLastQuestion={isLastQuestion}
          soundEnabled={soundEnabled}
          onNextQuestion={() => {
            setShowRoundBoard(false);
            if (!isLastQuestion) {
              onChangeQuestionIndex(activeQuestionIndex + 1);
            }
          }}
          onShowPodium={() => {
            setShowRoundBoard(false);
            setShowFinalPodium(true);
          }}
          onClose={() => setShowRoundBoard(false)}
        />
      )}

      {showFinalPodium && activeQuiz && (
        <KahootPodiumModal
          classTitle={activeClass?.name}
          quizTitle={activeQuiz.title}
          standings={finalStandings}
          soundEnabled={soundEnabled}
          onOpenReports={onOpenReports}
          onClose={() => setShowFinalPodium(false)}
        />
      )}
    </div>
  );
}
