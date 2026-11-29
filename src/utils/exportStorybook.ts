import type { StorybookProject, UploadedReferenceImage } from '../types/storybook';

export function formatCompleteStorybookText(project: StorybookProject): string {
  const lines: string[] = [];
  const { bookInfo, characterReference, frontCover, pages, closingPage, backCover } = project;

  lines.push('====================================================');
  lines.push('A. INFORMASI BUKU');
  lines.push('====================================================');
  lines.push(`Judul: ${bookInfo.title}`);
  if (bookInfo.subtitle) lines.push(`Subjudul: ${bookInfo.subtitle}`);
  lines.push(`Tema & Genre: ${bookInfo.genreTheme}`);
  lines.push(`Target Usia: ${bookInfo.targetAge}`);
  lines.push(`Jumlah Halaman Isi: ${bookInfo.pageCount} halaman`);
  lines.push(`Ukuran Buku: ${bookInfo.bookSize}`);
  lines.push(`Sistem Layout: ${bookInfo.layoutSystem}`);
  lines.push(`Gaya Ilustrasi: ${bookInfo.illustrationStyle}`);
  lines.push(`Mode Teks: ${bookInfo.textModeLabel}`);
  lines.push(`Bahasa: ${bookInfo.language}`);
  lines.push(`Premis Cerita: ${bookInfo.premiseSummary}`);
  lines.push('');

  lines.push('====================================================');
  lines.push('B. MASTER CHARACTER REFERENCE');
  lines.push('====================================================');
  lines.push(`Nama & Peran: ${characterReference.nameAndRole}`);
  lines.push(`Usia: ${characterReference.age}`);
  lines.push(`Bentuk Wajah: ${characterReference.facialStructure}`);
  lines.push(`Mata, Rambut & Kulit: ${characterReference.eyesHairSkin}`);
  lines.push(`Pakaian & Aksesori: ${characterReference.clothingAndAccessories}`);
  lines.push(`Proporsi Tubuh: ${characterReference.bodyProportions}`);
  lines.push(`Ciri Khas: ${characterReference.signatureTraits}`);
  lines.push(`Kepribadian & Ekspresi: ${characterReference.personalityAndExpression}`);
  lines.push(`Palet Warna: ${characterReference.colorPalette}`);
  lines.push(`Gaya Ilustrasi: ${characterReference.illustrationStyle}`);
  if (characterReference.supportingCharacters?.length) {
    lines.push(`Karakter Pendukung: ${characterReference.supportingCharacters.join(' | ')}`);
  }
  lines.push('');
  lines.push('Master Character Reference Prompt (English):');
  lines.push(characterReference.masterPrompt);
  lines.push('');

  lines.push('====================================================');
  lines.push('C. COVER DEPAN');
  lines.push('====================================================');
  lines.push(`Judul di Cover: ${frontCover.titleText}`);
  if (frontCover.subtitleOrAuthorLine) {
    lines.push(`Subjudul/Keterangan: ${frontCover.subtitleOrAuthorLine}`);
  }
  lines.push(`Deskripsi Adegan: ${frontCover.sceneDescription}`);
  lines.push(`Komposisi Cover: ${frontCover.pageComposition}`);
  lines.push('Prompt Cover Depan (English):');
  lines.push(frontCover.imagePrompt);
  lines.push('');

  lines.push('====================================================');
  lines.push('D. SELURUH HALAMAN ISI');
  lines.push('====================================================');
  for (const page of pages) {
    lines.push(`--- Halaman ${page.pageNumber}: ${page.sceneTitle} ---`);
    lines.push('Narasi Final:');
    lines.push(page.finalNarration);
    lines.push('');
    lines.push(`Deskripsi Adegan: ${page.sceneDescription}`);
    lines.push(`Komposisi Halaman: ${page.pageComposition}`);
    lines.push('Prompt Gambar (English):');
    lines.push(page.imagePrompt);
    lines.push('');
  }

  if (closingPage) {
    lines.push('====================================================');
    lines.push('E. HALAMAN TERAKHIR — PENUTUP DAN PESAN MORAL');
    lines.push('====================================================');
    lines.push(`Judul Adegan: ${closingPage.sceneTitle}`);
    lines.push('Narasi Penutup:');
    lines.push(closingPage.closingNarration);
    lines.push(`Pesan Moral: ${closingPage.moralMessage}`);
    lines.push(`Deskripsi Adegan: ${closingPage.sceneDescription}`);
    lines.push(`Komposisi Halaman: ${closingPage.pageComposition}`);
    lines.push('Prompt Gambar Penutup (English):');
    lines.push(closingPage.imagePrompt);
    lines.push('');
  }

  if (backCover) {
    lines.push('====================================================');
    lines.push('F. COVER BELAKANG');
    lines.push('====================================================');
    lines.push(`Sinopsis: ${backCover.synopsis}`);
    lines.push(`Kalimat Penutup: ${backCover.closingSentence}`);
    lines.push(`Deskripsi Adegan: ${backCover.sceneDescription}`);
    lines.push(`Komposisi Cover Belakang: ${backCover.pageComposition}`);
    lines.push('Prompt Cover Belakang (English):');
    lines.push(backCover.imagePrompt);
  }

  return lines.join('\n');
}

export function formatNarrationOnly(project: StorybookProject): string {
  const parts: string[] = [
    project.bookInfo.title,
    project.bookInfo.subtitle ? project.bookInfo.subtitle : '',
    '',
  ];
  for (const page of project.pages) {
    parts.push(`[Halaman ${page.pageNumber} — ${page.sceneTitle}]`);
    parts.push(page.finalNarration);
    parts.push('');
  }
  if (project.closingPage) {
    parts.push(`[Penutup — ${project.closingPage.sceneTitle}]`);
    parts.push(project.closingPage.closingNarration);
    parts.push(`Pesan Moral: ${project.closingPage.moralMessage}`);
    parts.push('');
  }
  if (project.backCover) {
    parts.push('[Sinopsis Cover Belakang]');
    parts.push(project.backCover.synopsis);
    parts.push(project.backCover.closingSentence);
  }
  return parts.filter((x) => x !== undefined).join('\n');
}

export async function processReferenceImageFile(file: File): Promise<UploadedReferenceImage> {
  const maxDimension = 1024;
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar referensi.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          const ratio = Math.min(maxDimension / width, maxDimension / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal memproses kanvas gambar.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mimeType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(mimeType, 0.88);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({
          name: file.name,
          mimeType,
          dataUrl,
          base64,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
