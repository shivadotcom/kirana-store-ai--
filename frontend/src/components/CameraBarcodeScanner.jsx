import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { X, AlertTriangle } from "lucide-react";

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.QR_CODE,
  Html5QrcodeSupportedFormats.DATA_MATRIX,
];

function playScanBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 1150;
    gain.gain.value = 0.08;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    setTimeout(() => {
      osc.stop();
      ctx.close().catch(() => {});
    }, 90);
  } catch {
    // ignore audio errors
  }
}

export default function CameraBarcodeScanner({
  onDetected,
  onClose,
  continuous = false,
  className = "",
}) {
  const containerIdRef = useRef(`ks-scanner-${Math.random().toString(36).slice(2, 9)}`);
  const lastScanRef = useRef({ code: "", ts: 0 });
  const onDetectedRef = useRef(onDetected);
  const onCloseRef = useRef(onClose);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    onDetectedRef.current = onDetected;
    onCloseRef.current = onClose;
  }, [onDetected, onClose]);

  useEffect(() => {
    let cancelled = false;
    let started = false;
    const elId = containerIdRef.current;
    const scanner = new Html5Qrcode(elId, {
      formatsToSupport: SUPPORTED_FORMATS,
      verbose: false,
    });

    const handleSuccess = (decodedText) => {
      const code = String(decodedText || "").trim();
      if (!code) return;
      const now = Date.now();
      if (
        lastScanRef.current.code === code &&
        now - lastScanRef.current.ts < 1500
      ) {
        return;
      }
      lastScanRef.current = { code, ts: now };
      playScanBeep();
      onDetectedRef.current?.(code);
      if (!continuous && !cancelled) {
        onCloseRef.current?.();
      }
    };

    const startScanner = async () => {
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 10,
            qrbox: (vw, vh) => {
              const safeW = Math.max(150, Math.min(260, Math.floor((vw || 300) * 0.82)));
              const safeH = Math.max(80, Math.min(130, Math.floor((vh || 220) * 0.55)));
              return { width: safeW, height: safeH };
            },
          },
          handleSuccess,
          () => {}
        );
        started = true;
        if (cancelled) {
          await scanner.stop().catch(() => {});
          scanner.clear();
          return;
        }
        // Ensure video element renders visibly on mobile Safari/Chrome
        const videoEl = document.querySelector(`#${elId} video`);
        if (videoEl) {
          videoEl.setAttribute("playsinline", "true");
          videoEl.setAttribute("muted", "true");
          videoEl.style.width = "100%";
          videoEl.style.height = "auto";
          videoEl.style.display = "block";
        }
        setStarting(false);
      } catch (err) {
        if (!cancelled) {
          setStarting(false);
          const msg = err?.message || String(err || "Camera start failed");
          setError(
            `Camera error: ${msg}. Please allow camera permission in Chrome settings or type the barcode.`
          );
        }
      }
    };

    startScanner();

    return () => {
      cancelled = true;
      if (started) {
        scanner
          .stop()
          .then(() => scanner.clear())
          .catch(() => {});
      }
    };
  }, [continuous]);

  return (
    <div
      className={`rounded-xl overflow-hidden border border-emerald-300 bg-slate-900 relative ${className}`}
    >
      <div
        id={containerIdRef.current}
        className="w-full min-h-[200px] bg-slate-900 [&_video]:w-full [&_video]:h-auto [&_video]:block [&_video]:object-cover"
      />

      {starting && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-white text-xs font-semibold pointer-events-none">
          Starting camera scanner...
        </div>
      )}

      {error && (
        <div className="p-3 bg-amber-50 text-amber-900 text-[11px] font-medium flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="px-2.5 py-1.5 bg-slate-950/85 text-white text-[10px] flex items-center justify-between gap-2">
        <span>Align barcode horizontally inside box</span>
        <button
          type="button"
          onClick={onClose}
          className="text-rose-300 hover:text-rose-200 font-bold inline-flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3 h-3" />
          <span>Close</span>
        </button>
      </div>
    </div>
  );
}
