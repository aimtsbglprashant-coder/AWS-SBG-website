import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import {
  Camera,
  CameraOff,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Upload,
  RefreshCw,
  QrCode
} from 'lucide-react';
import api from '../../api/axios';

const DEFAULT_SCANNER_REGION_ID = 'aws-sbg-qr-scanner-region';

/**
 * AdminQrScanner
 * Live camera & image QR scanner.
 * Defaults to marking attendance via /api/attendance/admin/scan,
 * or delegates raw decoded tokens when `onTokenDecoded` is provided.
 */
export const AdminQrScanner = ({
  eventId,
  eventTitle,
  onScanSuccess,
  onTokenDecoded,
  regionId = DEFAULT_SCANNER_REGION_ID
}) => {
  const [scanning, setScanning] = useState(false);
  const [starting, setStarting] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [cameraError, setCameraError] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [verifying, setVerifying] = useState(false);

  const scannerRef = useRef(null);
  const isVerifyingRef = useRef(false);
  const lastScanRef = useRef({ token: '', timestamp: 0 });
  const fileInputRef = useRef(null);

  const stopScanner = async () => {
    try {
      if (scannerRef.current && scannerRef.current.isScanning) {
        await scannerRef.current.stop();
      }
      if (scannerRef.current) {
        await scannerRef.current.clear();
      }
    } catch {
      // Safe cleanup when scanner already stopped
    } finally {
      scannerRef.current = null;
      setScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      stopScanner();
    };
  }, []);

  useEffect(() => {
    setScanResult(null);
    lastScanRef.current = { token: '', timestamp: 0 };
  }, [eventId]);

  const submitScannedToken = async (rawToken) => {
    if (!onTokenDecoded && !eventId) {
      setScanResult({
        type: 'error',
        title: 'No event selected',
        message: 'Please select an event before scanning participant passes.'
      });
      return;
    }

    const now = Date.now();
    if (rawToken === lastScanRef.current.token && now - lastScanRef.current.timestamp < 2500) {
      return;
    }
    if (isVerifyingRef.current) return;

    lastScanRef.current = { token: rawToken, timestamp: now };
    isVerifyingRef.current = true;
    setVerifying(true);

    try {
      if (onTokenDecoded) {
        await onTokenDecoded(rawToken);
        return;
      }

      const res = await api.post('/api/attendance/admin/scan', {
        eventId,
        qrToken: rawToken
      });

      if (res.data?.success) {
        setScanResult({
          type: 'success',
          title: res.data.message || 'Attendance Marked Successfully',
          participant: res.data.participant
        });
        if (onScanSuccess) onScanSuccess(res.data.participant);
      }
    } catch (err) {
      const status = err.response?.status;
      const data = err.response?.data || {};

      if (status === 409 || data.duplicate || data.code === 'ALREADY_ATTENDED') {
        setScanResult({
          type: 'duplicate',
          title: 'Duplicate attendance scan',
          message: data.message || 'Attendance has already been recorded for this participant.',
          participant: data.participant
        });
      } else {
        setScanResult({
          type: 'error',
          title:
            data.code === 'WRONG_EVENT'
              ? 'Wrong event pass'
              : data.code === 'NOT_ELIGIBLE'
                ? 'Unconfirmed registration'
                : 'Invalid QR code',
          message: data.message || 'Invalid or Unrecognized QR Code',
          participant: data.participant || null
        });
      }
    } finally {
      isVerifyingRef.current = false;
      setVerifying(false);
    }
  };

  const startScanner = async () => {
    if (!onTokenDecoded && !eventId) {
      setCameraError('Select an event first before starting the camera scanner.');
      return;
    }

    setStarting(true);
    setCameraError('');
    await stopScanner();

    try {
      const instance = new Html5Qrcode(regionId);
      scannerRef.current = instance;

      let availableCameras = cameras;
      if (availableCameras.length === 0) {
        try {
          availableCameras = await Html5Qrcode.getCameras();
          setCameras(availableCameras || []);
          if (availableCameras?.length > 0 && !selectedCameraId) {
            const backCam = availableCameras.find((c) => /back|rear|environment/i.test(c.label));
            setSelectedCameraId((backCam || availableCameras[0]).id);
          }
        } catch {
          // Camera enumeration blocked until permission prompt accepts
        }
      }

      const cameraConfig = selectedCameraId
        ? selectedCameraId
        : { facingMode: 'environment' };

      await instance.start(
        cameraConfig,
        {
          fps: 10,
          qrbox: { width: 240, height: 240 },
          aspectRatio: 1.0
        },
        (decodedText) => {
          submitScannedToken(decodedText);
        },
        () => {
          // Frame decode misses are normal during scanning
        }
      );

      setScanning(true);
    } catch (err) {
      setCameraError(
        err?.message ||
          'Unable to access camera. Check browser camera permissions or upload a QR image below.'
      );
      await stopScanner();
    } finally {
      setStarting(false);
    }
  };

  const handleScanImageFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setCameraError('');
    try {
      const reader = new Html5Qrcode(regionId);
      const decodedText = await reader.scanFile(file, false);
      await submitScannedToken(decodedText);
      try {
        await reader.clear();
      } catch {
        // ignore clear error
      }
    } catch {
      setScanResult({
        type: 'error',
        title: 'Invalid QR code',
        message: 'Invalid or Unrecognized QR Code'
      });
    }
  };

  return (
    <div className="bg-[#1B2230] border border-white/15 p-5 sm:p-6 space-y-5 font-sans">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold text-[#A855F7]">
            <QrCode className="w-4 h-4" />
            <span>{onTokenDecoded ? 'Refreshment QR scanner' : 'Live event check-in scanner'}</span>
          </div>
          <h2 className="font-display text-lg font-bold text-white mt-0.5">
            {eventTitle
              ? `Scanning: ${eventTitle}`
              : onTokenDecoded
                ? 'Scan pass across all events or select one'
                : 'Select an event to scan passes'}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cameras.length > 1 && !scanning && (
            <select
              value={selectedCameraId}
              onChange={(e) => setSelectedCameraId(e.target.value)}
              className="bg-[#11151D] border border-white/15 px-3 py-2 text-xs text-white focus:outline-none focus:border-[#A855F7]"
            >
              {cameras.map((cam, idx) => (
                <option key={cam.id} value={cam.id}>
                  {cam.label || `Camera ${idx + 1}`}
                </option>
              ))}
            </select>
          )}

          {!scanning ? (
            <button
              type="button"
              onClick={startScanner}
              disabled={starting || (!onTokenDecoded && !eventId)}
              className="btn-primary py-2 px-4 text-xs disabled:opacity-50"
            >
              <Camera className="w-4 h-4" />
              <span>{starting ? 'Starting camera...' : 'Start scanner'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={stopScanner}
              className="btn-secondary py-2 px-4 text-xs border-red-500/40 text-red-300 hover:border-red-400"
            >
              <CameraOff className="w-4 h-4" />
              <span>Stop scanner</span>
            </button>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleScanImageFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={(!onTokenDecoded && !eventId) || scanning}
            title="Scan a saved QR pass image when no camera is active"
            className="btn-secondary py-2 px-3.5 text-xs disabled:opacity-50"
          >
            <Upload className="w-3.5 h-3.5 text-[#FF9800]" />
            <span>Scan image</span>
          </button>
        </div>
      </div>

      {cameraError && (
        <div className="p-3.5 bg-red-950/40 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <XCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{cameraError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={onTokenDecoded ? 'lg:col-span-12' : 'lg:col-span-6'}>
          <div className="bg-[#11151D] border border-white/15 p-3 relative min-h-[280px] flex flex-col items-center justify-center">
            <div id={regionId} className="w-full max-w-[360px] mx-auto" />
            {!scanning && (
              <div className="text-center space-y-2 py-8 px-4">
                <Camera className="w-10 h-10 text-text-muted mx-auto" />
                <p className="text-xs text-text-secondary">
                  Click <strong>Start scanner</strong> to request camera access or upload a QR image.
                </p>
              </div>
            )}
            {verifying && (
              <div className="mt-2 flex items-center gap-2 text-xs text-[#C084FC]">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Verifying QR token...</span>
              </div>
            )}
          </div>
        </div>

        {!onTokenDecoded && (
          <div className="lg:col-span-6">
            {!scanResult ? (
              <div className="bg-[#11151D] border border-white/10 p-6 min-h-[280px] flex flex-col items-center justify-center text-center space-y-2">
                <QrCode className="w-9 h-9 text-text-muted" />
                <h3 className="font-display text-sm font-bold text-white">Ready for verification</h3>
                <p className="text-xs text-text-secondary max-w-sm">
                  Scan results appear here immediately. You do not need to refresh between participant check-ins.
                </p>
              </div>
            ) : scanResult.type === 'success' ? (
              <div className="bg-emerald-950/30 border-2 border-emerald-500/60 p-6 space-y-4">
                <div className="flex items-center gap-2.5 text-emerald-400">
                  <CheckCircle2 className="w-6 h-6 shrink-0" />
                  <h3 className="font-display text-lg font-bold">{scanResult.title}</h3>
                </div>
                {scanResult.participant && (
                  <div className="bg-[#11151D]/80 border border-emerald-500/20 p-4 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Participant</span>
                      <span className="text-white font-bold">{scanResult.participant.participantName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Roll number</span>
                      <span className="text-white font-semibold">{scanResult.participant.rollNumber}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Event</span>
                      <span className="text-text-secondary truncate">{scanResult.participant.eventName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Check-in time</span>
                      <span className="text-emerald-400 font-semibold">
                        {scanResult.participant.attendedAt
                          ? new Date(scanResult.participant.attendedAt).toLocaleString()
                          : 'Just now'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : scanResult.type === 'duplicate' ? (
              <div className="bg-amber-950/30 border-2 border-amber-500/60 p-6 space-y-4">
                <div className="flex items-center gap-2.5 text-amber-300">
                  <AlertTriangle className="w-6 h-6 shrink-0" />
                  <div>
                    <h3 className="font-display text-base font-bold">{scanResult.title}</h3>
                    <p className="text-xs text-amber-200/80">{scanResult.message}</p>
                  </div>
                </div>
                {scanResult.participant && (
                  <div className="bg-[#11151D]/80 border border-amber-500/20 p-4 space-y-2 text-xs">
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Participant</span>
                      <span className="text-white font-bold">{scanResult.participant.participantName}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Roll number</span>
                      <span className="text-white font-semibold">{scanResult.participant.rollNumber}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-text-muted">Original check-in</span>
                      <span className="text-amber-300 font-semibold">
                        {scanResult.participant.attendedAt
                          ? new Date(scanResult.participant.attendedAt).toLocaleString()
                          : 'Recorded earlier'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-red-950/30 border-2 border-red-500/60 p-6 space-y-3">
                <div className="flex items-center gap-2.5 text-red-400">
                  <XCircle className="w-6 h-6 shrink-0" />
                  <h3 className="font-display text-base font-bold">{scanResult.title}</h3>
                </div>
                <p className="text-xs text-red-200">{scanResult.message}</p>
                {scanResult.participant && (
                  <div className="bg-[#11151D]/80 border border-red-500/20 p-3 text-xs space-y-1">
                    <div>
                      <span className="text-text-muted">Holder:</span>{' '}
                      <span className="text-white font-semibold">{scanResult.participant.participantName}</span> ({scanResult.participant.rollNumber})
                    </div>
                    {scanResult.participant.eventName && (
                      <div>
                        <span className="text-text-muted">Pass event:</span>{' '}
                        <span className="text-red-300">{scanResult.participant.eventName}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminQrScanner;
