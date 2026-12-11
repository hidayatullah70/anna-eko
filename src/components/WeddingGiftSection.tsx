import { useRef, useState } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { Check, Copy, CreditCard, Download, QrCode } from 'lucide-react';
import { BANK_ACCOUNTS } from '../lib/weddingData';

export function WeddingGiftSection() {
  const [activeTab, setActiveTab] = useState<'transfer' | 'barcode'>('transfer');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const qrRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const copyText = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    } catch {
      // Fallback copy via temporary textarea
      const textarea = document.createElement('textarea');
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const downloadBarcode = (accountId: string, accountHolder: string, bankShort: string) => {
    const container = qrRefs.current[accountId];
    const canvas = container?.querySelector('canvas');
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `QRIS-Wedding-${bankShort}-${accountHolder.replace(/\s+/g, '-')}.png`;
    link.click();
  };

  return (
    <section id="kado" className="py-14 sm:py-20 lg:py-28 px-4 sm:px-10 bg-white border-t border-[#E4E2DD]">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 sm:pb-10 border-b border-[#E4E2DD]">
          <div className="max-w-xl">
            <p className="text-xs tracking-[0.16em] text-[#2D4739] font-medium mb-3">
              Wedding Gift
            </p>
            <h2 className="font-editorial text-[clamp(2rem,8.5vw,3rem)] text-[#141413] leading-[1.08] text-balance">
              Tanda Kasih Digital
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#575652] leading-relaxed">
              Doa restu Anda adalah hadiah terindah bagi kami. Namun apabila Bapak/Ibu/Saudara/i berkenan memberikan tanda kasih, dapat disalurkan melalui transfer rekening atau scan barcode QRIS berikut.
            </p>
          </div>

          <div
            className="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-[#F2F1EE] w-full sm:w-auto"
            role="tablist"
            aria-label="Metode pemberian hadiah"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'transfer'}
              onClick={() => setActiveTab('transfer')}
              className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-3 sm:px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'transfer'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#575652] hover:text-[#141413]'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5 shrink-0" />
              <span>Nomor Rekening</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'barcode'}
              onClick={() => setActiveTab('barcode')}
              className={`inline-flex items-center justify-center gap-2 min-h-[42px] px-3 sm:px-4 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'barcode'
                  ? 'bg-white text-[#141413] shadow-xs'
                  : 'text-[#575652] hover:text-[#141413]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>Barcode / QRIS</span>
            </button>
          </div>
        </div>

        {activeTab === 'transfer' ? (
          <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {BANK_ACCOUNTS.map((account) => {
              const isCopied = copiedId === account.id;
              return (
                <div
                  key={account.id}
                  className="bg-[#FAF9F7] border border-[#E4E2DD] p-5 sm:p-8 flex flex-col justify-between gap-7 sm:gap-8 min-w-0"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-medium tracking-[0.12em] text-[#2D4739]">
                        {account.bankShort}
                      </span>
                      <span className="text-xs text-[#6B6A66]">{account.branch}</span>
                    </div>

                    <p className="mt-2 text-sm text-[#575652]">{account.bankName}</p>

                    <div className="mt-5 sm:mt-6 font-mono tabular-nums text-[clamp(1.2rem,5.6vw,1.875rem)] font-medium text-[#141413] tracking-tight break-all sm:break-normal">
                      {account.accountNumber}
                    </div>
                    <p className="mt-2 text-sm text-[#575652]">
                      a.n. <span className="font-medium text-[#141413]">{account.accountHolder}</span>
                    </p>
                  </div>

                  <div className="pt-5 border-t border-[#E4E2DD] flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => void copyText(account.id, account.accountNumberClean)}
                      className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-[#141413] text-white text-xs font-medium hover:bg-[#2D4739] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      {isCopied ? (
                        <>
                          <Check className="w-3.5 h-3.5 shrink-0" />
                          <span>Nomor Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 shrink-0" />
                          <span>Salin No. Rekening</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('barcode')}
                      className="min-h-[44px] inline-flex items-center text-xs font-medium text-[#2D4739] hover:underline whitespace-nowrap cursor-pointer"
                    >
                      Lihat Barcode →
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="mt-8 sm:mt-10 grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {BANK_ACCOUNTS.map((account) => (
              <div
                key={account.id}
                className="bg-[#FAF9F7] border border-[#E4E2DD] p-5 sm:p-8 flex flex-col items-center text-center min-w-0"
              >
                <p className="text-xs tracking-[0.14em] text-[#2D4739] font-medium">
                  QRIS TRANSFER · {account.bankShort}
                </p>
                <h3 className="mt-1 font-editorial text-2xl text-[#141413]">
                  {account.accountHolder}
                </h3>
                <p className="mt-1 font-mono tabular-nums text-xs text-[#6B6A66] break-words">
                  {account.accountNumber} · {account.bankName}
                </p>

                <div
                  ref={(el) => {
                    qrRefs.current[account.id] = el;
                  }}
                  className="mt-5 sm:mt-6 p-3.5 sm:p-4 bg-white border border-[#E4E2DD] max-w-full [&>canvas]:max-w-full [&>canvas]:h-auto"
                >
                  <QRCodeCanvas
                    value={account.qrisPayload}
                    size={196}
                    level="M"
                    bgColor="#FFFFFF"
                    fgColor="#141413"
                    includeMargin={false}
                  />
                </div>

                <p className="mt-4 text-xs text-[#6B6A66] max-w-xs leading-relaxed">
                  Scan langsung dari aplikasi Mobile Banking atau E-Wallet (BCA Mobile, Livin&apos;, GoPay, OVO, Dana, ShopeePay).
                </p>

                <div className="mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-center gap-2.5 sm:gap-3 w-full">
                  <button
                    type="button"
                    onClick={() =>
                      downloadBarcode(account.id, account.accountHolder, account.bankShort)
                    }
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" />
                    <span>Unduh Barcode (PNG)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void copyText(`${account.id}-qr`, account.accountNumberClean)}
                    className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2.5 border border-[#E4E2DD] bg-white text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {copiedId === `${account.id}-qr` ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2D4739] shrink-0" />
                        <span>Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>Salin Rekening</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
