import React, { useState, useRef } from "react";
import { Upload, Scan, FileCode, AlertCircle, FileText, CheckCircle } from "lucide-react";
import { ScanResult } from "../types";

// Predefined test credentials so users can test immediately on a blank device
const SAMPLES = [
  {
    name: "Alex Rivera",
    id: "U20268841",
    label: "Alex Rivera (New Student)",
    desc: "Unregistered. Triggers OCR extraction & requests live Face ID mapping.",
    type: "new"
  },
  {
    name: "Amina Belo",
    id: "U20269045",
    label: "Amina Belo (New Student)",
    desc: "Unregistered. Triggers OCR extraction & requests live Face ID mapping.",
    type: "new"
  },
  {
    name: "Jane Doe",
    id: "STUD2026001",
    label: "Jane Doe (Registered student)",
    desc: "Existing. Logs automated attendance punch directly based on card scan.",
    type: "existing"
  },
  {
    name: "David Chen",
    id: "STUD2026042",
    label: "David Chen (Registered student)",
    desc: "Existing. Logs automated attendance punch directly based on card scan.",
    type: "existing"
  },
  {
    name: "Unreadable Card",
    id: "",
    label: "Blurry Scanner Demo",
    desc: "Fails OCR extraction to demonstrate system fault-handling.",
    type: "error"
  }
];

interface OCRScannerProps {
  onScanResult: (result: ScanResult) => void;
  onScanningState: (isScanning: boolean) => void;
}

export default function OCRScanner({ onScanResult, onScanningState }: OCRScannerProps) {
  const [dragActive, setDragActive] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<{ name: string; size: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Handle Drag Over
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  // Process File Base64
  const processFile = async (file: File) => {
    setIsScanning(true);
    onScanningState(true);
    setError(null);
    setSelectedFile({
      name: file.name,
      size: (file.size / 1024).toFixed(1) + " KB"
    });

    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = async () => {
      const base64 = reader.result as string;
      try {
        const response = await fetch("/api/scan-id", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            image: base64,
            mimeType: file.type || "image/jpeg",
            filename: file.name
          })
        });

        if (!response.ok) {
          throw new Error("Terminal network failed to resolve card scanning.");
        }

        const data: ScanResult = await response.json();
        onScanResult(data);
      } catch (err: any) {
        setError(err.message || "Scanning failed.");
      } finally {
        setIsScanning(false);
        onScanningState(false);
      }
    };
    reader.onerror = () => {
      setError("Failed to parse local file.");
      setIsScanning(false);
      onScanningState(false);
    };
  };

  // Convert File Input
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  // Simulate a model trigger from predefined options
  const triggerSimulation = async (sample: typeof SAMPLES[0]) => {
    setIsScanning(true);
    onScanningState(true);
    setError(null);
    setSelectedFile({
      name: sample.name.toLowerCase().replace(/\s+/g, "_") + "_badge_scan.png",
      size: "142.5 KB"
    });

    // We generate a simple sample SVG mock base64 representing the name and ID
    const sampleSVG = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="250" viewBox="0 0 400 250">
      <rect width="100%" height="100%" fill="#1e293b" rx="16"/>
      <rect x="250" y="30" width="120" height="120" fill="#334155" rx="8" />
      <text x="30" y="60" fill="#f8fafc" font-size="24" font-weight="bold">UNIVERSITY ID</text>
      <text x="30" y="110" fill="#94a3b8" font-size="14">STUDENT ID</text>
      <text x="30" y="130" fill="#38bdf8" font-size="18" font-weight="bold">${sample.id}</text>
      <text x="30" y="170" fill="#94a3b8" font-size="14">NAME</text>
      <text x="30" y="195" fill="#f8fafc" font-size="18" font-weight="bold">${sample.name}</text>
    </svg>`;
    const base64 = "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(sampleSVG)));

    try {
      // Simulate real delay for Gemini scanner aesthetics
      await new Promise((resolve) => setTimeout(resolve, 2000));

      if (sample.type === "error") {
        onScanResult({
          event_type: "ERROR",
          message: "Could not extract legible student info from the blurry card image. Please make sure the student ID card is visible and text is not obscured.",
          student_metadata: {
            student_id: "",
            full_name: "",
            is_new_student: false,
            identification_method: "ID_CARD_SCAN"
          },
          attendance_log: null,
          facility_stats: { current_occupancy: 0, total_entries_today: 0, total_exits_today: 0 },
          system_flags: { requires_face_capture: false, confidence_score: 0.12 }
        });
        return;
      }

      const response = await fetch("/api/scan-id", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image: base64,
          mimeType: "image/svg+xml",
          filename: sample.name.toLowerCase().replace(/\s+/g, "_") + "_card.svg"
        })
      });

      if (!response.ok) {
        throw new Error("OCR Simulator failed to reach endpoint.");
      }

      const data: ScanResult = await response.json();
      onScanResult(data);
    } catch (err: any) {
      setError(err.message || "Simulated scan failed.");
    } finally {
      setIsScanning(false);
      onScanningState(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-6" id="ocr-scanner-card">
      <h3 className="text-lg font-bold font-display text-slate-800 flex items-center gap-2 mb-4">
        <Scan className="w-5 h-5 text-indigo-600" />
        Multimodal ID Scanner
      </h3>

      {/* Drag & Drop Main Zone */}
      <div
        id="drag-file-uploader"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        className={`relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
          dragActive
            ? "border-indigo-500 bg-indigo-50"
            : isScanning
            ? "border-slate-200 bg-slate-50 cursor-not-allowed"
            : "border-slate-200 hover:border-indigo-400 hover:bg-slate-50"
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,application/pdf"
          className="hidden"
          onChange={handleFileChange}
          disabled={isScanning}
        />

        {isScanning ? (
          <div className="space-y-4 py-4" id="laser-scanner-overlay">
            {/* Horizontal scrolling laser line */}
            <div className="absolute inset-x-0 h-0.5 bg-red-500 shadow-[0_0_8px_#ef4444] scanner-laser"></div>
            <div className="flex justify-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700 animate-pulse">Running Vision Gemini Engine...</p>
              <p className="text-xs text-slate-400 mt-1">Extracting student credentials via OCR & matching database</p>
            </div>
          </div>
        ) : (
          <div className="space-y-3" id="standard-upload-display">
            <div className="mx-auto w-12 h-12 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700">
                Drag and drop student ID card here
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Supports PNG, JPG, SVG, or PDF cards
              </p>
            </div>
            <button
              type="button"
              className="text-xs font-semibold text-indigo-600 px-3 py-1.5 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors"
            >
              Browse Local File
            </button>
          </div>
        )}
      </div>

      {/* Selected File Badge */}
      {selectedFile && !error && (
        <div className="mt-3 flex items-center justify-between text-xs bg-slate-50 border border-slate-100 p-2.5 rounded-lg text-slate-600" id="selected-file-badge">
          <span className="flex items-center gap-1.5 truncate">
            <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
            <span className="font-medium truncate">{selectedFile.name}</span>
          </span>
          <span className="font-mono text-[10px] text-slate-400 bg-white border border-slate-100 px-1.5 py-0.5 rounded flex-shrink-0">
            {selectedFile.size}
          </span>
        </div>
      )}

      {error && (
        <div className="mt-3 p-3 bg-red-50 border border-red-100 text-red-700 rounded-lg text-xs flex items-start gap-2" id="ocr-error-message">
          <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
          <div>
            <span className="font-semibold block">OCR Exception</span>
            <span className="block mt-0.5">{error}</span>
          </div>
        </div>
      )}

      {/* Quick Emulator Samples Panel */}
      <div className="mt-5 border-t border-slate-100 pt-4" id="ocr-emulator">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest block mb-3 font-sans">
          Quick Preset Samples (No Camera/Files Required)
        </span>
        <div className="grid grid-cols-1 gap-2.5">
          {SAMPLES.map((sample, idx) => (
            <button
              key={idx}
              type="button"
              disabled={isScanning}
              onClick={() => triggerSimulation(sample)}
              className="group text-left p-3 rounded-xl border border-slate-100 shadow-3xs hover:border-indigo-200 hover:bg-indigo-[2px] transition-all flex items-center justify-between cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="pr-3">
                <span className="text-xs font-semibold text-slate-700 group-hover:text-indigo-600 block transition-colors">
                  {sample.label}
                </span>
                <span className="text-[11px] text-slate-400 block mt-0.5 leading-tight">
                  {sample.desc}
                </span>
              </div>
              <div className="flex-shrink-0">
                {sample.type === "new" ? (
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-sky-50 text-sky-600 rounded-md">
                    Enroll
                  </span>
                ) : sample.type === "existing" ? (
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-emerald-50 text-emerald-600 rounded-md">
                    Punch
                  </span>
                ) : (
                  <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 bg-rose-50 text-rose-600 rounded-md">
                    Fault
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
