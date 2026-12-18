import React from 'react';
import { QrCode, Download, CheckCircle2, Clock, Calendar, MapPin, User, Hash } from 'lucide-react';

/**
 * EventQrPassCard
 * Displays the confirmed participant's unique event QR registration pass with PNG card download.
 */
export const EventQrPassCard = ({ pass, compact = false }) => {
  if (!pass) return null;

  const isPresent = pass.attendanceStatus === 'PRESENT';
  const dateLabel = pass.eventDate
    ? new Date(pass.eventDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      })
    : 'Date TBD';

  const checkInLabel = pass.attendedAt
    ? new Date(pass.attendedAt).toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : null;

  const handleDownloadPass = () => {
    if (!pass.qrCodeDataUrl) return;

    const canvas = document.createElement('canvas');
    canvas.width = 720;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');

    if (!ctx) {
      const a = document.createElement('a');
      a.href = pass.qrCodeDataUrl;
      a.download = `aws-sbg-pass-${pass.rollNumber || 'attendee'}.png`;
      a.click();
      return;
    }

    // Background
    ctx.fillStyle = '#11151D';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Top purple accent bar
    ctx.fillStyle = '#A855F7';
    ctx.fillRect(0, 0, canvas.width, 10);

    // Card frame border
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);

    // Brand header
    ctx.fillStyle = '#C084FC';
    ctx.font = 'bold 20px Inter, system-ui, sans-serif';
    ctx.fillText('AWS STUDENT BUILDER GROUP • AIMT', 56, 78);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 34px "Space Grotesk", Inter, sans-serif';
    const titleWords = (pass.eventName || 'AWS SBG Event').slice(0, 44);
    ctx.fillText(titleWords, 56, 128);

    ctx.fillStyle = '#CBD5E1';
    ctx.font = '18px Inter, system-ui, sans-serif';
    ctx.fillText(`${dateLabel}  •  ${pass.venue || 'Campus / Online'}`, 56, 162);

    // Divider
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fillRect(56, 190, canvas.width - 112, 1);

    // QR Code white container
    const qrImg = new Image();
    qrImg.onload = () => {
      const boxSize = 360;
      const boxX = (canvas.width - boxSize) / 2;
      const boxY = 224;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(boxX, boxY, boxSize, boxSize);
      ctx.drawImage(qrImg, boxX + 20, boxY + 20, boxSize - 40, boxSize - 40);

      // Attendee details box
      ctx.fillStyle = '#1B2230';
      ctx.fillRect(56, 620, canvas.width - 112, 224);
      ctx.strokeStyle = 'rgba(168, 85, 247, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(56, 620, canvas.width - 112, 224);

      ctx.fillStyle = '#A3B0C2';
      ctx.font = '15px Inter, system-ui, sans-serif';
      ctx.fillText('PARTICIPANT', 84, 658);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 26px "Space Grotesk", Inter, sans-serif';
      ctx.fillText(pass.participantName || '', 84, 692);

      ctx.fillStyle = '#A3B0C2';
      ctx.font = '15px Inter, system-ui, sans-serif';
      ctx.fillText('COLLEGE ROLL NUMBER', 84, 738);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 22px Inter, system-ui, sans-serif';
      ctx.fillText(pass.rollNumber || '', 84, 770);

      ctx.fillStyle = '#A3B0C2';
      ctx.font = '15px Inter, system-ui, sans-serif';
      ctx.fillText('STATUS', 420, 738);
      ctx.fillStyle = isPresent ? '#34D399' : '#C084FC';
      ctx.font = 'bold 20px Inter, system-ui, sans-serif';
      ctx.fillText(isPresent ? 'Checked in' : 'Confirmed pass', 420, 770);

      ctx.fillStyle = '#A3B0C2';
      ctx.font = '14px Inter, system-ui, sans-serif';
      ctx.fillText('Present this QR pass at check-in for verification.', 84, 822);

      const link = document.createElement('a');
      link.href = canvas.toDataURL('image/png');
      link.download = `aws-sbg-pass-${(pass.rollNumber || 'attendee').replace(/[^a-zA-Z0-9_-]/g, '')}.png`;
      link.click();
    };
    qrImg.src = pass.qrCodeDataUrl;
  };

  return (
    <div className="bg-[#11151D] border border-[#A855F7]/40 p-5 space-y-4 font-sans text-left">
      <div className="flex items-start justify-between gap-2 pb-3 border-b border-white/10">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#C084FC]">
            <QrCode className="w-3.5 h-3.5 text-[#A855F7]" />
            <span>Event entry pass</span>
          </div>
          {!compact && pass.eventName && (
            <h4 className="font-display font-bold text-sm text-white mt-1">{pass.eventName}</h4>
          )}
        </div>
        <span
          className={`px-2 py-0.5 text-xs font-semibold border shrink-0 ${
            isPresent
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : 'bg-[#A855F7]/15 border-[#A855F7]/40 text-[#C084FC]'
          }`}
        >
          {isPresent ? 'Attended' : 'Confirmed'}
        </span>
      </div>

      {/* QR Image */}
      {pass.qrCodeDataUrl && (
        <div className="bg-white p-3 w-44 h-44 mx-auto border border-white/20 flex items-center justify-center">
          <img
            src={pass.qrCodeDataUrl}
            alt={`Attendance QR pass for ${pass.participantName}`}
            className="w-full h-full object-contain"
          />
        </div>
      )}

      {/* Pass Metadata */}
      <div className="bg-[#1B2230] border border-white/10 p-3.5 space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-muted flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-[#A855F7]" />
            Name
          </span>
          <span className="text-white font-semibold truncate">{pass.participantName}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-muted flex items-center gap-1.5">
            <Hash className="w-3.5 h-3.5 text-[#EC45E8]" />
            Roll number
          </span>
          <span className="text-white font-semibold">{pass.rollNumber}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-muted flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-[#FF9800]" />
            Date
          </span>
          <span className="text-text-secondary">{dateLabel}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-text-muted flex items-center gap-1.5">
            {isPresent ? (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-text-muted" />
            )}
            Attendance
          </span>
          <span className={isPresent ? 'text-emerald-400 font-semibold' : 'text-text-secondary'}>
            {isPresent ? `Checked in${checkInLabel ? ` (${checkInLabel})` : ''}` : 'Pending check-in'}
          </span>
        </div>
      </div>

      {pass.qrCodeDataUrl && (
        <button
          type="button"
          onClick={handleDownloadPass}
          className="w-full btn-primary justify-center py-2.5 text-xs"
        >
          <Download className="w-4 h-4" />
          <span>Download QR pass</span>
        </button>
      )}
    </div>
  );
};

export default EventQrPassCard;
