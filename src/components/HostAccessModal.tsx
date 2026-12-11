import { useState } from 'react';
import { Lock, X } from 'lucide-react';
import { HOST_ADMIN_EMAIL, signInWithGoogle } from '../lib/firebase';

interface HostAccessModalProps {
  open: boolean;
  onClose: () => void;
  onVerified: () => void;
}

const HOST_PIN = '311226';

export function HostAccessModal({ open, onClose, onVerified }: HostAccessModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  if (!open) return null;

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === HOST_PIN) {
      setPin('');
      setError(null);
      onVerified();
    } else {
      setError('PIN tuan rumah tidak sesuai.');
    }
  };

  const handleAdminGoogleLogin = async () => {
    setError(null);
    setAuthLoading(true);
    try {
      const cred = await signInWithGoogle();
      const email = cred.user.email?.toLowerCase();
      if (email === HOST_ADMIN_EMAIL.toLowerCase()) {
        onVerified();
      } else {
        setError('Akun Google ini bukan akun admin tuan rumah.');
      }
    } catch {
      setError('Gagal masuk dengan Google. Gunakan PIN tuan rumah sebagai alternatif.');
    } finally {
      setAuthLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="host-access-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm bg-white border border-[#E4E2DD] p-6 text-[#141413]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#E4E2DD]">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#2D4739]" />
            <h3 id="host-access-title" className="font-editorial text-2xl text-[#141413]">
              Akses Tuan Rumah
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1 text-[#6B6A66] hover:text-[#141413] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-xs text-[#575652] leading-relaxed">
          Khusus mempelai dan panitia untuk membuat link undangan eksklusif per nama tamu.
        </p>

        <form onSubmit={handlePinSubmit} className="mt-4 space-y-3">
          <div>
            <label htmlFor="host-pin-input" className="block text-xs font-medium text-[#141413] mb-1.5">
              PIN Tuan Rumah
            </label>
            <input
              id="host-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => {
                setPin(e.target.value);
                setError(null);
              }}
              placeholder="Masukkan 6 digit PIN"
              className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E4E2DD] font-mono text-sm tracking-widest text-[#141413] focus:outline-none focus:border-[#2D4739]"
            />
          </div>

          {error && <p className="text-xs text-[#9E3223]">{error}</p>}

          <button
            type="submit"
            className="w-full px-4 py-2.5 bg-[#2D4739] text-white text-xs font-medium hover:bg-[#1F352B] transition-colors cursor-pointer"
          >
            Buka Panel Generator Link
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-[#E4E2DD]">
          <button
            type="button"
            disabled={authLoading}
            onClick={() => void handleAdminGoogleLogin()}
            className="w-full px-4 py-2.5 border border-[#E4E2DD] bg-[#FAF9F7] text-xs font-medium text-[#141413] hover:bg-[#F2F1EE] transition-colors disabled:opacity-60 cursor-pointer"
          >
            {authLoading ? 'Memverifikasi...' : 'Atau Masuk dengan Google (Admin)'}
          </button>
        </div>
      </div>
    </div>
  );
}
