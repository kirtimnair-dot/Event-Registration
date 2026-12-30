import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Copy, Check, Download, ExternalLink } from 'lucide-react';

interface ShareQrTabProps {
  slug: string;
  title: string;
}

export function ShareQrTab({ slug, title }: ShareQrTabProps) {
  const [copied, setCopied] = useState(false);
  const qrWrapperRef = useRef<HTMLDivElement>(null);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/events/${slug}`
      : `/events/${slug}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleDownloadQr = () => {
    const canvas = qrWrapperRef.current?.querySelector('canvas');
    if (!canvas) return;
    const pngUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `${slug || 'event'}-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="rounded-xl border border-[#1E3A5F] bg-[#0F2238] p-5 sm:p-7 space-y-6">
      <div className="space-y-1">
        <h3 className="text-base font-bold text-[#F1F5F9]">Share Event Registration Link</h3>
        <p className="text-xs sm:text-sm text-[#94A3B8]">
          Copy the direct link or download the QR code PNG for posters and slides.
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          readOnly
          value={shareUrl}
          className="flex-1 rounded-lg border border-[#1E3A5F] bg-[#0A192F] px-3.5 py-2.5 text-sm font-mono text-[#38BDF8]"
        />
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white px-4 py-2.5 text-sm font-semibold cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-4 w-4 text-emerald-300" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-4 w-4" />
              Copy Link
            </>
          )}
        </button>
        <a
          href={`/events/${slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#1E3A5F] bg-[#0A192F] hover:border-[#38BDF8]/50 text-[#F1F5F9] px-4 py-2.5 text-sm font-semibold"
        >
          <ExternalLink className="h-4 w-4" />
          Open
        </a>
      </div>

      <div className="flex flex-col items-center justify-center rounded-xl border border-[#1E3A5F] bg-[#0A192F] p-6 space-y-4">
        <div
          ref={qrWrapperRef}
          className="rounded-xl bg-white p-4 shadow-sm border border-[#1E3A5F]"
        >
          <QRCodeCanvas
            value={shareUrl}
            size={220}
            level="H"
            fgColor="#002855"
            bgColor="#FFFFFF"
            includeMargin
          />
        </div>
        <p className="text-xs text-[#94A3B8] text-center">
          QR Code for <strong className="text-[#F1F5F9]">{title}</strong>
        </p>
        <button
          type="button"
          onClick={handleDownloadQr}
          className="inline-flex items-center gap-2 rounded-lg bg-[#00629B] hover:bg-[#0077BD] text-white px-4 py-2.5 text-sm font-semibold transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Download QR PNG
        </button>
      </div>
    </div>
  );
}
