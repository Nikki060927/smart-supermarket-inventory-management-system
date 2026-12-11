"use client";

import React, { useEffect, useRef, useState } from "react";
import { Camera, ScanBarcode, X, AlertCircle, CheckCircle2 } from "lucide-react";

interface BarcodeScannerModalProps {
  isOpen: boolean;
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onDetected: (code: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  title = "Scan Product Barcode",
  subtitle = "Use your webcam or scan with a USB/Bluetooth barcode scanner.",
  onClose,
  onDetected,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const manualInputRef = useRef<HTMLInputElement | null>(null);

  const [manualCode, setManualCode] = useState("");
  const [cameraStatus, setCameraStatus] = useState<
    "starting" | "active" | "unsupported" | "denied" | "stopped"
  >("stopped");
  const [statusNote, setStatusNote] = useState<string>("");

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraStatus("stopped");
  };

  useEffect(() => {
    if (!isOpen) {
      stopCamera();
      setManualCode("");
      return;
    }

    // Focus the USB/manual barcode input right away
    setTimeout(() => {
      manualInputRef.current?.focus();
    }, 80);

    let cancelled = false;
    let rafId: number | null = null;

    const startCameraScanner = async () => {
      if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia) {
        setCameraStatus("unsupported");
        setStatusNote("Camera access is not available in this browser. Use a USB scanner or type the code below.");
        return;
      }

      setCameraStatus("starting");
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
          audio: false,
        });

        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }

        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraStatus("active");

        const BarcodeDetectorCtor = (window as any).BarcodeDetector;
        if (!BarcodeDetectorCtor) {
          setStatusNote(
            "Camera preview is active, but automatic camera barcode decoding is not supported in this browser. Please use a USB/Bluetooth scanner or enter the barcode below."
          );
          return;
        }

        const detector = new BarcodeDetectorCtor({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"],
        });

        const scanFrame = async () => {
          if (cancelled || !videoRef.current) return;
          try {
            if (videoRef.current.readyState >= 2) {
              const barcodes = await detector.detect(videoRef.current);
              if (barcodes && barcodes.length > 0 && barcodes[0].rawValue) {
                const detected = String(barcodes[0].rawValue).trim().toUpperCase();
                stopCamera();
                onDetected(detected);
                onClose();
                return;
              }
            }
          } catch {
            // Ignore transient frame detection errors
          }
          rafId = requestAnimationFrame(scanFrame);
        };

        rafId = requestAnimationFrame(scanFrame);
      } catch {
        if (!cancelled) {
          setCameraStatus("denied");
          setStatusNote(
            "Could not open camera (permission denied or no camera connected). You can still scan using a USB/Bluetooth barcode scanner below."
          );
        }
      }
    };

    startCameraScanner();

    return () => {
      cancelled = true;
      if (rafId !== null) cancelAnimationFrame(rafId);
      stopCamera();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = manualCode.trim().toUpperCase();
    if (!cleaned) return;
    stopCamera();
    onDetected(cleaned);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-fade-in">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 border border-blue-200">
              <ScanBarcode className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <p className="text-xs text-slate-500">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            aria-label="Close scanner"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Camera Feed Box */}
        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-900 relative aspect-video flex items-center justify-center">
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-full w-full object-cover ${
              cameraStatus === "active" ? "block" : "hidden"
            }`}
          />

          {cameraStatus === "active" && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="h-28 w-64 rounded-xl border-2 border-emerald-400/90 shadow-[0_0_0_9999px_rgba(15,23,42,0.35)]" />
            </div>
          )}

          {cameraStatus !== "active" && (
            <div className="p-6 text-center text-slate-300 space-y-2">
              <Camera className="h-8 w-8 mx-auto text-slate-400" />
              <p className="text-sm font-medium">
                {cameraStatus === "starting"
                  ? "Starting camera..."
                  : "Camera scanner unavailable"}
              </p>
            </div>
          )}
        </div>

        {statusNote && (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
            <AlertCircle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
            <span>{statusNote}</span>
          </div>
        )}

        {/* USB / Manual Barcode Input */}
        <form onSubmit={handleManualSubmit} className="mt-4 space-y-2">
          <label className="block text-sm font-semibold text-slate-700">
            USB / Bluetooth Scanner or Manual Barcode
          </label>
          <div className="flex gap-2">
            <input
              ref={manualInputRef}
              type="text"
              value={manualCode}
              onChange={(e) => setManualCode(e.target.value)}
              placeholder="Scan barcode here or type code..."
              className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Use Code</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

