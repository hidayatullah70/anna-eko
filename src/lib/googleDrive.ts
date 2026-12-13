import type { WishRecord } from '../components/RsvpWishesSection';

export const DRIVE_RSVP_FILENAME = 'Rekap RSVP & Ucapan — Cici & Nazi';

export interface DriveFileInfo {
  id: string;
  name: string;
  webViewLink?: string;
  modifiedTime?: string;
}

const ATTENDANCE_TEXT: Record<WishRecord['attendance'], string> = {
  hadir: 'Hadir',
  ragu: 'Masih Ragu',
  tidak_hadir: 'Berhalangan Hadir',
};

const SESSION_TEXT: Record<WishRecord['session'], string> = {
  akad: 'Akad Nikah (31 Des 2026)',
  resepsi: 'Resepsi (1 Jan 2027)',
  keduanya: 'Akad & Resepsi',
  tidak_hadir: 'Titip Doa',
};

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildRsvpCsvContent(wishes: WishRecord[]): string {
  const headers = [
    'No',
    'Nama Tamu',
    'Hubungan',
    'Konfirmasi Kehadiran',
    'Sesi Acara',
    'Jumlah Tamu',
    'Ucapan & Doa',
    'Waktu Kirim',
  ];

  const rows = wishes.map((w, idx) => {
    const timestamp = w.createdAt
      ? w.createdAt.toDate().toLocaleString('id-ID', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-';

    return [
      idx + 1,
      w.guestName,
      w.relationship,
      ATTENDANCE_TEXT[w.attendance] || w.attendance,
      SESSION_TEXT[w.session] || w.session,
      w.guestCount,
      w.message,
      timestamp,
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  // Prefix UTF-8 BOM so Excel and Google Sheets preserve accents & formatting
  return `\uFEFF${[headers.join(','), ...rows].join('\r\n')}`;
}

export function downloadRsvpCsvFile(wishes: WishRecord[]): void {
  const csv = buildRsvpCsvContent(wishes);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'rekap-rsvp-cici-nazi.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function findExistingRsvpDriveFile(
  accessToken: string,
): Promise<DriveFileInfo | null> {
  const safeName = DRIVE_RSVP_FILENAME.replace(/'/g, "\\'");
  const query = encodeURIComponent(
    `name='${safeName}' and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
  );
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,webViewLink,modifiedTime)&orderBy=modifiedTime desc&pageSize=1`,
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  );

  if (!res.ok) {
    throw new Error(`Google Drive API error (${res.status})`);
  }

  const data = (await res.json()) as { files?: DriveFileInfo[] };
  return data.files && data.files.length > 0 ? data.files[0] : null;
}

export async function createRsvpSheetInDrive(
  accessToken: string,
  wishes: WishRecord[],
): Promise<DriveFileInfo> {
  const csvContent = buildRsvpCsvContent(wishes);
  const boundary = `wedding_rsvp_${Date.now()}`;

  const metadata = {
    name: DRIVE_RSVP_FILENAME,
    mimeType: 'application/vnd.google-apps.spreadsheet',
  };

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    JSON.stringify(metadata),
    `--${boundary}`,
    'Content-Type: text/csv; charset=UTF-8',
    '',
    csvContent,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink,modifiedTime',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal membuat spreadsheet di Google Drive (${res.status}): ${errText}`);
  }

  return (await res.json()) as DriveFileInfo;
}

export async function updateRsvpSheetInDrive(
  accessToken: string,
  fileId: string,
  wishes: WishRecord[],
): Promise<DriveFileInfo> {
  const csvContent = buildRsvpCsvContent(wishes);

  const res = await fetch(
    `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(fileId)}?uploadType=media&fields=id,name,webViewLink,modifiedTime`,
    {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'text/csv; charset=UTF-8',
      },
      body: csvContent,
    },
  );

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gagal memperbarui spreadsheet di Google Drive (${res.status}): ${errText}`);
  }

  return (await res.json()) as DriveFileInfo;
}
