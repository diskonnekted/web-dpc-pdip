// ============================================================
// DEFAULT CONTENT — nilai awal semua konten landing page.
// Nilai dari database (/api/settings, key "cms_*") menimpa
// default ini. Site tetap tampil utuh walau API gagal.
// ============================================================

export const DEFAULT_CONTENT: Record<string, any> = {
  cms_topbar: {
    text1: 'Solid Bergerak',
    text2: 'Gotong Royong',
    instagram: 'https://www.instagram.com/pdiperjuanganbanjarnegara/',
    youtube: 'https://www.youtube.com/c/PDIPBanjarnegara',
    facebook: '',
    twitter: '',
    tiktok: '',
  },

  cms_footer: {
    description:
      'Portal informasi resmi DPC PDI Perjuangan Kabupaten Banjarnegara. Berjuang untuk kesejahteraan rakyat.',
    address: 'Jl. Letnan Karjono No 21, Parakancanggah Banjarnegara Jawa Tengah - Indonesia',
    email: 'sekretariat@pdip-banjarnegara.id',
    phone: '(0286) 592707',
    instagram: 'https://www.instagram.com/pdiperjuanganbanjarnegara/',
    youtube: 'https://www.youtube.com/c/PDIPBanjarnegara',
    facebook: '',
    twitter: '',
    tiktok: '',
    mapCoords: '-7.3909213069062,109.70636000185057',
    copyright: 'DPC PDI Perjuangan Banjarnegara. All Rights Reserved.',
  },

  cms_hero: {
    title1: 'BANGKIT BERGERAK',
    title2: 'BERSAMA RAKYAT',
    subtitle:
      'Kota yang penuh semangat, ambil kesempatan Anda untuk maju bersama kami mewujudkan keadilan sosial.',
    ctaText: 'Gabung Kampanye',
    ctaLink: '/gabung',
    image: '/hero.jpg',
  },

  cms_sambutan: {
    label: 'Sambutan Ketua DPC',
    heading1: 'Terus Melangkah dalam',
    heading2: 'Satu Barisan Gotong Royong',
    quote:
      'PDI Perjuangan bukan sekadar wadah politik, melainkan sebuah alat perjuangan bagi wong cilik. Kami berkomitmen untuk terus bergerak secara solid, merapatkan barisan, dan mengedepankan gotong royong demi terwujudnya keadilan sosial bagi seluruh masyarakat Banjarnegara.',
    text: 'Selamat datang di portal informasi resmi DPC PDI Perjuangan Kabupaten Banjarnegara. Melalui wadah digital ini, kami berupaya menyajikan transparansi kegiatan, memudahkan akses layanan publik seperti KIP/PIP, dan mendengar aspirasi masyarakat secara langsung. Mari bersinergi dan bergotong royong membangun masa depan yang lebih baik.',
    name: 'H. Nuryanto',
    title: 'Ketua DPC PDI Perjuangan',
    masaBakti: 'Masa Bakti 2025 - 2030',
    img: '/ketua_dpc_nuryanto.jpg',
    ctaText: 'Selengkapnya Visi & Misi',
  },

  cms_tentang: {
    label: 'Tentang Kami',
    heading: 'Membangun Masa Depan Bersama Rakyat',
    text: 'PDI Perjuangan DPC Banjarnegara berdedikasi untuk melayani masyarakat. Kami percaya pada kekuatan gotong royong dan tindakan politik nyata untuk memecahkan masalah mendasar di masyarakat.',
    checks: [
      'Komite Aksi Politik Rakyat',
      'Advokasi Kebijakan Publik',
      'Pemberdayaan Ekonomi Lokal',
      'Pelayanan Kesehatan Gratis',
    ],
    img: '/kegiatan.jpg',
    ctaText: 'Lebih Lanjut Tentang Kami',
  },

  cms_agenda: {
    label: 'Agenda Terdekat',
    date: '10 Januari 2027, 09:00 WIB',
    title: 'Peringatan HUT ke-28 PDI Perjuangan',
    location: 'Banjarnegara, Jawa Tengah',
  },

  cms_programs: {
    label: 'Program Kerja',
    heading1: 'Kerja Nyata Untuk',
    heading2: 'Rakyat',
    items: [
      {
        title: 'Kerja Komunitas Pendorong Perubahan',
        img: '/media/84165_pdip-cegah-stunting.jpeg',
        desc: 'Gotong royong bersama masyarakat desa untuk membangun lingkungan yang lebih baik dan mandiri.',
      },
      {
        title: 'Pendidikan & Akses Sekolah',
        img: '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg',
        desc: 'Memastikan setiap anak Banjarnegara mendapatkan akses pendidikan yang layak dan berkualitas.',
      },
      {
        title: 'Pelayanan Publik & Reformasi',
        img: '/media/banteng-banjarnegara-mulai-panaskan-mesin-partai-00969umqUf.jpg',
        desc: 'Mengawal pelayanan publik agar efektif, transparan, dan berpihak kepada rakyat kecil.',
      },
      {
        title: 'Keadilan Sistem Hukum Kita',
        img: '/media/84165_pdip-cegah-stunting.jpeg',
        desc: 'Mengawal tegaknya hukum yang adil dan tidak diskriminatif bagi seluruh rakyat.',
      },
    ],
  },

  cms_instagram: {
    heading: 'Kabar Banteng Instagram',
    subtitle: 'Ikuti update kegiatan terbaru kami melalui akun resmi @pdiperjuanganbanjarnegara',
    profileUrl: 'https://www.instagram.com/pdiperjuanganbanjarnegara/',
    handle: '@pdiperjuanganbanjarnegara',
    posts: [
      { text: 'Rapat Koordinasi DPC', img: '/media/banteng-banjarnegara-mulai-panaskan-mesin-partai-00969umqUf.jpg' },
      { text: 'Bakti Sosial & Gotong Royong', img: '/media/84165_pdip-cegah-stunting.jpeg' },
      { text: 'Apel Siaga Kader Juang', img: '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg' },
      { text: 'Konsolidasi PAC Kecamatan', img: '/media/banteng-banjarnegara-mulai-panaskan-mesin-partai-00969umqUf.jpg' },
      { text: 'Sosialisasi Program KIP/PIP', img: '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg' },
      { text: 'Peringatan HUT PDI Perjuangan', img: '/media/84165_pdip-cegah-stunting.jpeg' },
    ],
  },

  cms_faq: {
    label: 'Tanya Jawab',
    heading1: 'Pertanyaan',
    heading2: 'Yang Sering',
    heading3: 'Diajukan',
    intro: 'Punya pertanyaan lain terkait keanggotaan atau program partai? Jangan ragu untuk menghubungi sekretariat DPC kami.',
    items: [
      {
        q: 'Bagaimana cara menjadi relawan partai?',
        a: 'PDI Perjuangan terbuka bagi siapapun yang ingin berjuang bersama. Anda dapat mendaftar langsung ke kantor DPC terdekat atau melalui portal pendaftaran kader online kami.',
      },
      {
        q: 'Apakah saya harus hadir secara fisik saat rapat partai?',
        a: 'Kehadiran fisik sangat diapresiasi untuk memperkuat rasa gotong royong, namun beberapa kegiatan juga kami selenggarakan secara hybrid (online dan offline).',
      },
      {
        q: 'Apa program prioritas DPC Banjarnegara saat ini?',
        a: 'Fokus utama kami adalah pemberdayaan ekonomi UMKM, perbaikan akses pendidikan dasar, dan layanan kesehatan gratis melalui posko-posko partai di tingkat kecamatan.',
      },
      {
        q: 'Bagaimana cara mengajukan aspirasi warga?',
        a: 'Aspirasi dapat disampaikan melalui perwakilan Fraksi PDIP di DPRD, pengurus Ranting, atau secara langsung melalui kotak aduan di website ini.',
      },
    ],
  },

  cms_blog: {
    label: 'Pembaruan Terbaru',
    heading1: 'Pelajaran inspiratif',
    heading2: 'untuk',
    headingHighlight: 'pemimpin masa depan',
    ctaText: 'Lihat Semua Artikel',
    placeholderImg: '/media/banteng-banjarnegara-mulai-panaskan-mesin-partai-00969umqUf.jpg',
    fallbacks: [
      {
        title: 'Suara yang dibungkam: mengungkap kisah keberanian yang terlupakan.',
        img: '/media/banteng-banjarnegara-mulai-panaskan-mesin-partai-00969umqUf.jpg',
        category: 'Opini',
      },
      {
        title: 'Dari protes menuju kebijakan: transformasi politik yang nyata.',
        img: '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg',
        category: 'Nasional',
      },
      {
        title: 'Bagaimana pertemuan publik membangun kepercayaan masyarakat.',
        img: '/media/84165_pdip-cegah-stunting.jpeg',
        category: 'Daerah',
      },
    ],
  },

  cms_kontak: {
    address: 'Jl. Letnan Karjono No 21, Parakancanggah Banjarnegara Jawa Tengah - Indonesia',
    email: 'sekretariat@pdip-banjarnegara.id',
    phone: '(0286) 592707',
    wa: '',
    mapCoords: '-7.3909213069062,109.70636000185057',
  },

  cms_kippip: {
    pipTitle: 'Syarat PIP 2026',
    pipDesc: 'Program Indonesia Pintar (PIP) ditujukan untuk siswa SD, SMP, SMA/SMK dari keluarga miskin/rentan miskin.',
    syaratPip: [
      'Peserta didik pemegang Kartu Indonesia Pintar (KIP).',
      'Berasal dari keluarga peserta PKH atau pemegang KKS.',
      'Siswa yatim, piatu, atau yatim piatu.',
      'Menyiapkan Fotokopi KK & Akta Kelahiran.',
      'Surat Keterangan Tidak Mampu (SKTM) dari Desa/Kelurahan.',
    ],
    kipTitle: 'Syarat KIP Kuliah 2026',
    kipDesc: 'Bantuan pendidikan untuk lulusan SMA/sederajat yang akan melanjutkan ke perguruan tinggi.',
    syaratKip: [
      'Lulusan SMA/SMK/MA tahun 2026, 2025, atau 2024.',
      'Memiliki potensi akademik baik namun memiliki keterbatasan ekonomi.',
      'Memiliki NISN, NPSN, dan NIK yang valid di Dapodik.',
      'Lulus seleksi penerimaan mahasiswa baru di PTN/PTS berakreditasi.',
    ],
  },

  cms_genz_home: {
    stats: [
      { title: 'Kader Muda Bergabung', val: '1,425', desc: 'Anak muda Banjarnegara' },
      { title: 'Total Gotong-Royong', val: '124 Aksi', desc: 'Pendidikan & Lingkungan' },
      { title: 'Kaderisasi Aktif', val: '840 Lulus', desc: 'Modul Marhaen Academy' },
    ],
    leaderboard: [
      { name: 'Siti Rahma', PAC: 'PAC Batur', level: 15, xp: 4500, avatar: '/avatar_siti.png' },
      { name: 'Budi Santoso', PAC: 'PAC Wanadadi', level: 12, xp: 3200, avatar: '/avatar_budi.png' },
      { name: 'Lia Ananda', PAC: 'PAC Purwareja Klampok', level: 9, xp: 1850, avatar: '/avatar_lia.png' },
      { name: 'Aditya Pratama', PAC: 'PAC Madukara', level: 8, xp: 1500, avatar: '/avatar_aditya.png' },
    ],
    activities: [
      { user: '@siti_rahma', action: 'menyelesaikan kuis', detail: 'Digital Activist', time: '2 menit lalu', xp: '+500 XP' },
      { user: '@rendy_bnr', action: 'mendaftar relawan', detail: 'Tanam 1000 Pohon Dieng', time: '10 menit lalu', xp: '+50 XP' },
      { user: '@lia_ananda', action: 'menyukai video', detail: 'Literasi Digital Anti Scam!', time: '15 menit lalu', xp: '+20 XP' },
    ],
  },

  cms_marhaen_feed: {
    videos: [
      {
        id: 1,
        url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
        title: 'Gotong Royong di Era Digital',
        author: '@marhaen_muda',
        likes: 1240,
        comments: [
          { user: '@budi_pdi', text: 'Bener banget! Digitalisasi gotong royong mantap!' },
          { user: '@siti_muda', text: 'Bermanfaat sekali kontennya kak.' },
        ],
      },
      {
        id: 2,
        url: 'https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerEscapes.mp4',
        title: 'Literasi Digital Anti Scam!',
        author: '@windy_tech',
        likes: 3450,
        comments: [
          { user: '@jokobnr', text: 'Penting nih buat emak-emak biar ga ketipu scam' },
          { user: '@lutfi_digital', text: 'Terima kasih edukasinya DPC!' },
        ],
      },
    ],
  },

  cms_genz_care: {
    jobs: [
      { id: 1, title: 'Social Media Admin', biz: 'Kopi Marhaen Banjarnegara', salary: 'Rp 1.5 - 2.5 jt' },
      { id: 2, title: 'Desainer Grafis Freelance', biz: 'Batik Tulis Gumelem', salary: 'Project-based' },
      { id: 3, title: 'Content Creator TikTok', biz: 'Kuliner Dawet Ayu', salary: 'Rp 2 jt / bln' },
    ],
    volunteers: [
      { id: 1, title: 'Tanam 1000 Pohon Dieng', date: 'Minggu, 21 Juni 2026', loc: 'Kawasan Wisata Dieng' },
      { id: 2, title: 'Clean-Up Sungai Serayu', date: 'Sabtu, 27 Juni 2026', loc: 'Pinggiran Sungai Serayu' },
    ],
  },

  cms_genz_academy: {
    courses: [
      { id: 1, title: 'Marhaen 101', duration: '5 min', xp: 200 },
      { id: 2, title: 'Digital Activist', duration: '10 min', xp: 500 },
      { id: 3, title: 'Community Organizer', duration: '15 min', xp: 800 },
      { id: 4, title: 'Policy Maker Muda', duration: '20 min', xp: 1000 },
    ],
  },

  cms_profil: {
    bannerImage: '/3.jpg',
    bannerTitleTentang: 'Mengenal Lebih Dekat',
    bannerTitleAdart: 'AD / ART PARTAI',
    bannerSubtitleTentang: 'Sejarah, Visi, Misi, dan Perjuangan DPC PDI Perjuangan Banjarnegara.',
    bannerSubtitleAdart: 'Anggaran Dasar & Anggaran Rumah Tangga PDI Perjuangan sebagai konstitusi tertinggi organisasi.',
    sejarahTitle1: 'Sejarah Perjuangan',
    sejarahTitle2: 'Partai',
    sejarahP1: 'Partai Demokrasi Indonesia Perjuangan (PDI-P) lahir dari fusi beberapa partai politik dan melewati dinamika sejarah yang panjang demi mempertahankan ideologi Pancasila dan ajaran Bung Karno.',
    sejarahP2: 'Di tingkat daerah, DPC PDI Perjuangan Banjarnegara terus mengobarkan semangat gotong royong dan marhaenisme, berdiri di garis depan dalam memperjuangkan hak-hak rakyat kecil (wong cilik) di wilayah Banjarnegara.',
    sejarahImage: '/media/apel-siaga-dpc-pdip-banjarnegara-jawa-tengah-sabtu-2762020_169.jpeg',
    stat1Value: '1999',
    stat1Label: 'Tahun Deklarasi PDI Perjuangan',
    stat2Value: 'Jutaan',
    stat2Label: 'Kader & Simpatisan Aktif',
    visiText: '"Menjadi partai politik pelopor yang solid, kuat, dan mengakar di tengah rakyat untuk mewujudkan Indonesia yang berdaulat di bidang politik, berdikari di bidang ekonomi, dan berkepribadian dalam kebudayaan."',
    misiList: [
      'Mempertahankan dan mewujudkan cita-cita proklamasi 17 Agustus 1945.',
      'Menjaga keutuhan Negara Kesatuan Republik Indonesia (NKRI) berlandaskan Pancasila.',
      'Membangun tatanan kehidupan bermasyarakat yang berkeadilan sosial.',
      'Mengembangkan pemberdayaan ekonomi kerakyatan (Marhaenisme).',
      'Mencetak kader-kader pemimpin bangsa yang berintegritas dan melayani rakyat.',
    ],
    adartQuote: '"Anggaran Dasar dan Anggaran Rumah Tangga ini berlaku bagi para pengurus, anggota, dan seluruh simpatisan PDI Perjuangan di tingkat Pusat, DPP, DPW, DPC, PAC, dan semua tingkatan."',
    adartLabel: 'Aturan Disiplin',
    adartSectionTitle: 'Fungsi Utama AD / ART',
    fungsiList: [
      { title: 'Landasan Gerak', text: 'Sebagai pedoman arah perjuangan partai agar tetap tegak lurus pada ideologi Pancasila dan ajaran Bung Karno dalam menyejahterakan rakyat.' },
      { title: 'Aturan Main Organisasi', text: 'Mengatur mekanisme pengambilan keputusan di berbagai level struktural, hak & kewajiban anggota, serta sanksi disiplin partai.' },
      { title: 'Penyelesaian Perselisihan', text: 'Menjadi rujukan konstitusional tertinggi untuk menuntaskan berbagai dinamika internal partai secara terhormat dan adil.' },
    ],
    adartDocUrl: '',
    adartDocLabel: 'Unduh Dokumen AD/ART (PDF)',
  },

  cms_pac_list: [
    'PAC Banjarnegara', 'PAC Batur', 'PAC Wanadadi', 'PAC Madukara',
    'PAC Purwareja Klampok', 'PAC Karangkobar', 'PAC Kalibening',
  ],
};
