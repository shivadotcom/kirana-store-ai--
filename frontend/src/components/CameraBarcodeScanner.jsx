import React, { useEffect, useRef, useState } from "react";
import { Html5Qrcode, Html5QrcodeSupportedFormats } from "html5-qrcode";
import { X, Camera, AlertTriangle } from "lucide-react";

const SUPPORTED_FORMATS = [
  Html5QrcodeSupportedFormats.EAN_13,
  Html5QrcodeSupportedFormats.EAN_8,
  Html5QrcodeSupportedFormats.UPC_A,
  Html5QrcodeSupportedFormats.UPC_E,
  Html5QrcodeSupportedFormats.CODE_128,
  Html5QrcodeSupportedFormats.CODE_39,
  Html5QrcodeSupportedFormats.ITF,
  Html5QrcodeSupportedFormats.QR_CODE,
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
  const scannerRef = useRef(null);
  const lastScanRef = useRef({ code: "", ts: 0 });
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(true);

  useEffect(() => {
    let mounted = true;
    const scanner = new Html5Qrcode(containerIdRef.current, {
      formatsToSupport: SUPPORTED_FORMATS,
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false,
    });
    scannerRef.current = scanner;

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
      onDetected?.(code);
      if (!continuous && mounted) {
        onClose?.();
      }
    };

    const start = async () => {
      try {
        await scanner.start(
          { facingMode: "environment" },
          {
            fps: 12,
            qrbox: (viewfinderWidth, viewfinderHeight) => {
              const w = Math.min(280, Math.floor(viewfinderWidth * 0.85));
              const h = Math.min(130, Math.floor(viewfinderHeight * 0.55));
              return { width: Math.max(180, w), height: Math.max(85, h) };
            },
            aspectRatio: 16 / 9,
          },
          handleSuccess,
          () => {}
        );
        if (mounted) setStarting(false);
      } catch {
        if (mounted) {
          setStarting(false);
          setError(
            "Unable to start rear camera. Check browser camera permission or type barcode manually."
          );
        }
      }
    };

    start();

    return () => {
      mounted = false;
      const inst = scannerRef.current;
      scannerRef.current = null;
      if (inst) {
        try {
          if (inst.isScanning) {
            inst.stop().then(() => inst.clear()).catch(() => {});
          } else {
            inst.clear();
          }
        } catch {
          // ignore cleanup errors
        }
      }
    };
  }, [continuous]);

  return (
    <div
      className={`rounded-xl overflow-hidden border border-emerald-300 bg-slate-900 relative ${className}`}
    >
      <div id={containerIdRef.current} className="w-full min-h-[170px]" />

      {starting && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/80 text-white text-xs font-semibold">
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
