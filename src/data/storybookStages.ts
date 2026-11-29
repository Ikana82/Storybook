import type { StageKey, StorybookSpec, LayoutSystemId } from '../types/storybook';

export interface StageOption {
  value: string;
  label: string;
  description: string;
  badgeText?: string;
}

export interface StageDefinition {
  key: StageKey;
  stepNumber: number;
  title: string;
  question: string;
  helperText: string;
  allowCustom: boolean;
  customPlaceholder?: string;
  options: StageOption[];
}

export const INITIAL_SPEC: StorybookSpec = {
  themeGenre: '',
  mainCharacter: '',
  targetAge: '',
  pageCount: 0,
  bookSize: '',
  layoutSystem: '',
  customLayoutNotes: '',
  illustrationStyle: '',
  textMode: '',
  language: '',
  additionalInfo: '',
  referenceImage: null,
};

export const STAGE_DEFINITIONS: StageDefinition[] = [
  {
    key: 'themeGenre',
    stepNumber: 1,
    title: 'Tema dan Genre',
    question: 'Tema dan genre cerita apa yang ingin Anda buat hari ini?',
    helperText: 'Pilih satu genre utama atau tulis konsep cerita Anda sendiri secara bebas.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Cerita fantasi tentang anak pembuat jam di desa awan...',
    options: [
      {
        value: 'Dongeng Anak',
        label: 'Dongeng Anak',
        description: 'Kisah hangat penuh keajaiban, persahabatan, dan imajinasi klasik.',
      },
      {
        value: 'Fabel',
        label: 'Fabel',
        description: 'Tokoh hewan menggemaskan yang membawa kebijaksanaan dan empati.',
      },
      {
        value: 'Cerita Fantasi',
        label: 'Cerita Fantasi',
        description: 'Dunia ajaib, makhluk imajinatif, dan petualangan melampaui batas nyata.',
      },
      {
        value: 'Cerita Petualangan',
        label: 'Cerita Petualangan',
        description: 'Ekspedisi seru, rasa ingin tahu, keberanian, dan penemuan baru.',
      },
      {
        value: 'Cerita Edukasi',
        label: 'Cerita Edukasi',
        description: 'Mengajarkan sains, alam, kebiasaan baik, atau kecerdasan emosional.',
      },
      {
        value: 'Cerita Islami',
        label: 'Cerita Islami',
        description: 'Nilai akhlak mulia, rasa syukur, kejujuran, dan kisah inspiratif Islami.',
      },
      {
        value: 'Legenda dan Cerita Rakyat Nusantara',
        label: 'Legenda Nusantara',
        description: 'Kearifan lokal, budaya Indonesia, dan dongeng tradisional yang ramah anak.',
      },
    ],
  },
  {
    key: 'mainCharacter',
    stepNumber: 2,
    title: 'Tokoh Utama',
    question: 'Siapa tokoh utama dalam buku cerita ini?',
    helperText: 'Sebutkan nama, sosok/spesies, ciri visual, atau unggah gambar referensi karakter jika sudah punya.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Arka, anak perempuan 6 tahun berambut keriting sebahu dengan jaket hujan kuning...',
    options: [
      {
        value: 'Nala, anak perempuan 6 tahun yang ceria, berambut ikal diikat dua pita biru, memakai baju terusan katun dan tas selempang kecil',
        label: 'Nala (Anak Perempuan Penjelajah)',
        description: 'Usia 6 tahun, penuh rasa ingin tahu, selalu membawa buku catatan kecil.',
      },
      {
        value: 'Bara, anak laki-laki 7 tahun berambut ikal gelap, berkacamata bulat tipis, memakai sweter rajut hijau dan sepatu bot kanvas',
        label: 'Bara (Anak Laki-laki Penemu)',
        description: 'Usia 7 tahun, lembut hati, suka mengamati bintang dan merakit benda.',
      },
      {
        value: 'Kiko, anak rubah kecil berbulu oranye hangat dengan syal rajut biru dan tas selempang daun',
        label: 'Kiko (Rubah Kecil Bersyal Biru)',
        description: 'Fabel ramah, pemberani namun kadang pemalu saat bertemu teman baru.',
      },
      {
        value: 'Rara, kancil cerdik bertopi anyaman pandan kecil dan rompi kain tenun Nusantara',
        label: 'Rara (Kancil Cerdik Nusantara)',
        description: 'Sosok fabel klasik Nusantara dengan sentuhan budaya lokal yang hangat.',
      },
    ],
  },
  {
    key: 'targetAge',
    stepNumber: 3,
    title: 'Target Usia',
    question: 'Untuk kelompok usia berapa buku cerita ini ditujukan?',
    helperText: 'Target usia menentukan panjang kalimat, kosakata, kompleksitas konflik, dan kepadatan teks per halaman.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Anak usia 4-6 tahun (pembaca pemula bersama orang tua)...',
    options: [
      {
        value: '2-4 Tahun (Balita)',
        label: '2–4 Tahun (Balita)',
        description: 'Kalimat sangat singkat, ritmis, kosakata sederhana, fokus objek visual jelas.',
      },
      {
        value: '5-7 Tahun (Pra-sekolah & Awal SD)',
        label: '5–7 Tahun (Pra-sekolah & Awal SD)',
        description: 'Narasi ekspresif 2–4 kalimat per halaman, alur jelas dan hangat.',
      },
      {
        value: '8-10 Tahun (Pembaca Mandiri)',
        label: '8–10 Tahun (Pembaca Mandiri)',
        description: 'Narasi lebih kaya, dialog hidup, konflik emosional dan penyelesaian bermakna.',
      },
      {
        value: '11-12 Tahun (Pra-remaja)',
        label: '11–12 Tahun (Pra-remaja)',
        description: 'Cerita berlapis dengan karakter berkembang, kedalaman tema, dan refleksi.',
      },
    ],
  },
  {
    key: 'pageCount',
    stepNumber: 4,
    title: 'Jumlah Halaman Isi',
    question: 'Berapa banyak halaman isi yang ingin Anda buat?',
    helperText: 'Tidak termasuk cover depan, halaman penutup moral, dan cover belakang. Jumlah halaman akan diikuti secara tepat.',
    allowCustom: true,
    customPlaceholder: 'Masukkan angka halaman isi (4 sampai 24)...',
    options: [
      {
        value: '6',
        label: '6 Halaman Isi',
        description: 'Ringkas dan padat, cocok untuk cerita balita atau buku mini.',
      },
      {
        value: '8',
        label: '8 Halaman Isi',
        description: 'Panjang seimbang untuk alur pembukaan, konflik, klimaks, dan resolusi.',
      },
      {
        value: '10',
        label: '10 Halaman Isi',
        description: 'Memberi ruang pengembangan adegan dan dialog yang lebih leluasa.',
      },
      {
        value: '12',
        label: '12 Halaman Isi',
        description: 'Standar buku cerita bergambar lengkap dengan ritme adegan mendalam.',
      },
      {
        value: '16',
        label: '16 Halaman Isi',
        description: 'Edisi penuh untuk petualangan panjang atau cerita pembaca mandiri.',
      },
    ],
  },
  {
    key: 'bookSize',
    stepNumber: 5,
    title: 'Ukuran Buku',
    question: 'Ukuran dan orientasi buku seperti apa yang Anda inginkan?',
    helperText: 'Rasio halaman memengaruhi rasio aspek (aspect ratio) dan komposisi visual dalam setiap prompt gambar.',
    allowCustom: true,
    customPlaceholder: 'Contoh: 24 x 24 cm Persegi Hardcover atau 16:9 Digital Storybook...',
    options: [
      {
        value: 'Persegi 21x21 cm (Rasio 1:1)',
        label: 'Persegi 21 × 21 cm (1:1)',
        description: 'Klasik dan seimbang untuk buku cerita anak cetak maupun digital.',
      },
      {
        value: 'Portrait 20x25 cm (Rasio 4:5)',
        label: 'Portrait 20 × 25 cm (4:5)',
        description: 'Tegak elegan, nyaman untuk komposisi karakter berdiri dan teks atas-bawah.',
      },
      {
        value: 'Landscape 28x21 cm (Rasio 4:3)',
        label: 'Landscape 28 × 21 cm (4:3)',
        description: 'Lebar sinematik, ideal untuk latar pemandangan luas dan spread horizontal.',
      },
      {
        value: 'A4 Portrait (21x29.7 cm)',
        label: 'A4 Portrait (21 × 29.7 cm)',
        description: 'Ukuran cetak standar dengan ruang lega untuk narasi dan ilustrasi.',
      },
      {
        value: 'A5 Portrait (14.8x21 cm)',
        label: 'A5 Portrait (14.8 × 21 cm)',
        description: 'Ringkas di genggaman anak, cocok untuk pembaca awal.',
      },
    ],
  },
  {
    key: 'layoutSystem',
    stepNumber: 6,
    title: 'Sistem Layout',
    question: 'Sistem layout halaman apa yang sesuai untuk buku ini?',
    helperText: 'Setiap sistem layout menentukan struktur adegan, penempatan teks, dan aturan prompt gambar.',
    allowCustom: true,
    customPlaceholder: 'Jelaskan tata letak khusus yang Anda inginkan...',
    options: [
      {
        value: 'Storybook Cinematic',
        label: 'Storybook Cinematic',
        description: 'Ilustrasi penuh berpanorama sinematik dengan kedalaman cahaya dan area ruang napas teks.',
      },
      {
        value: 'Classic Editorial',
        label: 'Classic Editorial',
        description: 'Narasi jadi fokus utama di atas latar putih atau pastel lembut dengan ilustrasi 2D sederhana berukuran kecil–sedang.',
      },
      {
        value: 'Clean PNG Illustration',
        label: 'Clean PNG Illustration',
        description: 'Aset ilustrasi terpisah tanpa teks di atas latar bersih/transparan untuk ditata ulang secara mandiri.',
      },
      {
        value: 'Hybrid Storybook',
        label: 'Hybrid Storybook',
        description: 'Perpaduan adegan penuh sinematik untuk klimaks dan ilustrasi vignette editorial untuk momen tenang.',
      },
      {
        value: 'Comic Storybook',
        label: 'Comic Storybook',
        description: 'Panel berurutan yang dinamis dengan alur aksi dan ruang dialog terstruktur.',
      },
    ],
  },
  {
    key: 'illustrationStyle',
    stepNumber: 7,
    title: 'Gaya Ilustrasi',
    question: 'Gaya ilustrasi visual apa yang paling cocok untuk cerita ini?',
    helperText: 'Gaya ilustrasi akan dikunci pada Master Character Reference dan seluruh halaman.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Teknik kolase kertas gunting pastel ala Eric Carle...',
    options: [
      {
        value: 'Warm Watercolor and Fine Ink Illustration',
        label: 'Cat Air & Tinta Halus (Watercolor & Ink)',
        description: 'Sapuan cat air transparan hangat di atas kertas katun dengan garis tinta ekspresif.',
      },
      {
        value: 'Minimalist 2D Classic Editorial Picture Book Art',
        label: '2D Editorial Klasik Sederhana',
        description: 'Garis bersih lembut, warna pastel tenang, tidak berlebihan dekorasi.',
      },
      {
        value: 'Whimsical Gouache Picture Book Illustration',
        label: 'Gouache Imajinatif (Picture Book)',
        description: 'Tekstur kuas gouache kaya warna, hangat, dan taktil seperti buku gambar klasik.',
      },
      {
        value: 'Soft Stylized 3D Storybook Render',
        label: '3D Storybook Lembut',
        description: 'Pencahayaan hangat lembut dan tekstur kain/kayu halus tanpa kesan plastik.',
      },
      {
        value: 'Nusantara Folk Art Storybook with Subtle Batik Motifs',
        label: 'Ilustrasi Folk Nusantara Hangat',
        description: 'Sentuhan motif tradisional Indonesia yang harmonis dengan palet warna alami.',
      },
      {
        value: 'Modern Flat Vector Children Illustration',
        label: 'Vektor Modern Cerah',
        description: 'Bentuk geometris ramah anak, kontras jelas, bersih, dan segar.',
      },
    ],
  },
  {
    key: 'textMode',
    stepNumber: 8,
    title: 'Mode Teks',
    question: 'Bagaimana Anda ingin menangani teks narasi pada prompt gambar?',
    helperText: 'Narasi final akan selalu ditampilkan lengkap di dokumen, namun Anda bisa memilih apakah teks juga masuk ke dalam gambar.',
    allowCustom: false,
    options: [
      {
        value: 'separate',
        label: 'Teks Terpisah (Layout Mandiri)',
        description: 'Prompt menghasilkan ilustrasi murni tanpa huruf/teks dengan ruang kosong rapi untuk tipografi.',
      },
      {
        value: 'integrated',
        label: 'Teks Terintegrasi dalam Gambar',
        description: 'Prompt menyertakan narasi final secara persis agar AI generator menuliskan teks langsung di halaman.',
      },
    ],
  },
  {
    key: 'language',
    stepNumber: 9,
    title: 'Bahasa Cerita',
    question: 'Bahasa apa yang digunakan untuk narasi buku cerita?',
    helperText: 'Catatan: Prompt text-to-image tetap disusun dalam bahasa Inggris agar optimal di AI Image Generator.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Bahasa Jawa Krama halus dengan terjemahan Indonesia...',
    options: [
      {
        value: 'Bahasa Indonesia',
        label: 'Bahasa Indonesia',
        description: 'Narasi hangat, alami, dan sesuai tingkat keterbacaan anak Indonesia.',
      },
      {
        value: 'English',
        label: 'English',
        description: 'Natural, rhythmic English children’s book prose.',
      },
      {
        value: 'Bilingual (Bahasa Indonesia & English)',
        label: 'Bilingual (Indonesia & English)',
        description: 'Setiap halaman memuat narasi dalam Bahasa Indonesia dan padanan English.',
      },
    ],
  },
  {
    key: 'additionalInfo',
    stepNumber: 10,
    title: 'Informasi Tambahan',
    question: 'Adakah pesan moral khusus, latar tempat, karakter pendukung, atau pantangan visual?',
    helperText: 'Opsional. Anda bisa menambahkan detail penting atau langsung melanjutkan ke ringkasan.',
    allowCustom: true,
    customPlaceholder: 'Contoh: Pesan moral tentang berani meminta maaf; latar desa tepi sawah; tanpa adegan menakutkan...',
    options: [
      {
        value: 'Pesan moral tentang empati, persahabatan, dan keberanian mencoba hal baru; suasana hangat dan menenangkan',
        label: 'Empati & Keberanian (Standar Hangat)',
        description: 'Fokus nilai kebaikan yang lembut dengan akhir menenangkan.',
      },
      {
        value: 'Pesan moral tentang menjaga alam dan rasa syukur; sertakan satu karakter sahabat hewan kecil yang setia',
        label: 'Cinta Alam & Sahabat Kecil',
        description: 'Tambahkan karakter pendamping dan nilai kepedulian lingkungan.',
      },
      {
        value: 'Tidak ada catatan khusus, serahkan pengembangan detail terbaik pada AI Editor',
        label: 'Serahkan pada AI Editor',
        description: 'AI Editor akan menyusun pesan moral dan latar terbaik sesuai tema.',
      },
    ],
  },
  {
    key: 'confirmation',
    stepNumber: 11,
    title: 'Ringkasan dan Konfirmasi',
    question: 'Tinjau seluruh spesifikasi buku Anda sebelum naskah dan prompt disusun.',
    helperText: 'Pastikan seluruh detail sudah sesuai. Anda masih dapat mengubah bagian mana pun sebelum disetujui.',
    allowCustom: false,
    options: [],
  },
];

export const LAYOUT_RULES_SUMMARY: Record<LayoutSystemId, string> = {
  'Storybook Cinematic':
    'Ilustrasi penuh layar berpanorama sinematik, pencahayaan atmosferik, kedalaman bidang, komposisi menyisakan ruang negatif alami bila teks terpisah.',
  'Classic Editorial':
    'Narasi menjadi fokus utama. Latar putih bersih atau pastel lembut, ilustrasi gaya 2D sederhana berukuran kecil hingga sedang, komposisi tenang tanpa dekorasi berlebihan, bukan ilustrasi sinematik penuh.',
  'Clean PNG Illustration':
    'Aset ilustrasi terpisah tanpa teks dan tanpa latar ramai, subjek utuh terisolasi di atas latar putih/transparan bersih agar siap ditempel ke tata letak mandiri.',
  'Hybrid Storybook':
    'Kombinasi adegan sinematik penuh untuk momen puncak/pembuka dan komposisi vignette editorial ringan untuk adegan transisi.',
  'Comic Storybook':
    'Tata letak panel sekuensial 2–4 panel per halaman dengan sudut kamera variatif dan ritme aksi yang jelas.',
  'Custom Layout':
    'Mengikuti spesifikasi tata letak khusus yang ditentukan oleh pengguna pada tiap halaman.',
};

export const QUICK_PRESETS: Array<{
  title: string;
  subtitle: string;
  spec: StorybookSpec;
}> = [
  {
    title: 'Lentera Kunang-Kunang',
    subtitle: 'Fabel · Usia 5–7 Tahun · 6 Halaman · Watercolor',
    spec: {
      themeGenre: 'Fabel',
      mainCharacter:
        'Kiko, anak rubah kecil berbulu oranye hangat dengan syal rajut biru dan tas selempang daun',
      targetAge: '5-7 Tahun (Pra-sekolah & Awal SD)',
      pageCount: 6,
      bookSize: 'Persegi 21x21 cm (Rasio 1:1)',
      layoutSystem: 'Storybook Cinematic',
      illustrationStyle: 'Warm Watercolor and Fine Ink Illustration',
      textMode: 'separate',
      language: 'Bahasa Indonesia',
      additionalInfo:
        'Pesan moral tentang menghargai keunikan teman dan keberanian menolong di malam hari; sahabat burung hantu kecil bernama Pipi.',
      referenceImage: null,
    },
  },
  {
    title: 'Perahu Kertas di Sungai Pagi',
    subtitle: 'Dongeng Anak · Usia 2–4 Tahun · 6 Halaman · Classic Editorial',
    spec: {
      themeGenre: 'Dongeng Anak',
      mainCharacter:
        'Nala, anak perempuan 4 tahun berambut pendek bergelombang dengan sweater biru langit dan sepatu kain cokelat',
      targetAge: '2-4 Tahun (Balita)',
      pageCount: 6,
      bookSize: 'Portrait 20x25 cm (Rasio 4:5)',
      layoutSystem: 'Classic Editorial',
      illustrationStyle: 'Minimalist 2D Classic Editorial Picture Book Art',
      textMode: 'separate',
      language: 'Bahasa Indonesia',
      additionalInfo:
        'Cerita tenang pengantar tidur tentang rasa syukur dan kesabaran; latar taman rumah yang teduh.',
      referenceImage: null,
    },
  },
  {
    title: 'Misteri Peta Rempah Nusantara',
    subtitle: 'Legenda Nusantara · Usia 8–10 Tahun · 8 Halaman · Hybrid Storybook',
    spec: {
      themeGenre: 'Legenda dan Cerita Rakyat Nusantara',
      mainCharacter:
        'Bara, anak laki-laki 9 tahun berkulit sawo matang, rambut ikal gelap, memakai rompi tenun biru tua dan membawa kompas kuningan kakeknya',
      targetAge: '8-10 Tahun (Pembaca Mandiri)',
      pageCount: 8,
      bookSize: 'Landscape 28x21 cm (Rasio 4:3)',
      layoutSystem: 'Hybrid Storybook',
      illustrationStyle: 'Nusantara Folk Art Storybook with Subtle Batik Motifs',
      textMode: 'separate',
      language: 'Bahasa Indonesia',
      additionalInfo:
        'Latar kepulauan Nusantara yang kaya rempah dan perahu pinisi; pesan moral tentang kerja sama dan menghormati warisan leluhur.',
      referenceImage: null,
    },
  },
];
