const NumberData = (() => {

  const NAMES = [
    'Angka Nol', 'Angka Satu', 'Angka Dua', 'Angka Tiga', 'Angka Empat',
    'Angka Lima', 'Angka Enam', 'Angka Tujuh', 'Angka Delapan', 'Angka Sembilan'
  ];

  // ─── Stroke generators ────────────────────────────────────────────────────

  function generateFromGuide(idx) {
    const data = GUIDE_DATA[idx];
    if (!data) return [[]];
    return [data.points];
  }

  // ─── Guide Data ────────────────────────────────────────────────────────────
  // Titik sesuai gambar referensi. start = index titik hijau.
  // Urutan titik = urutan menulis angka (1 tarikan).
  // TIDAK ada mirror — koordinat sesuai angka normal.

  const GUIDE_DATA = {

    // 0 — 14 titik, oval tegak, start kanan-atas CW
    // Bentuk: 2 titik atas (kanan hijau), 2 kolom 4 titik kiri-kanan, 2 titik bawah
    0: {
      points: [
        [0.50, 0.11], // 0 ← HIJAU (atas tengah)
        [0.60, 0.15], // 1 kanan atas          ←→ 15 [0.40, 0.15]
        [0.66, 0.25], // 2 kanan atas-tengah   ←→ 14 [0.34, 0.25]
        [0.68, 0.37], // 3 kanan tengah-atas   ←→ 13 [0.32, 0.37]
        [0.68, 0.50], // 4 kanan tengah        ←→ 12 [0.32, 0.50]
        [0.68, 0.63], // 5 kanan tengah-bawah  ←→ 11 [0.32, 0.63]
        [0.66, 0.75], // 6 kanan bawah-tengah  ←→ 10 [0.34, 0.75]
        [0.60, 0.85], // 7 kanan bawah         ←→  9 [0.40, 0.85]
        [0.50, 0.91], // 8 bawah tengah
        [0.40, 0.85], // 9
        [0.34, 0.75], // 10
        [0.32, 0.63], // 11
        [0.32, 0.50], // 12
        [0.32, 0.37], // 13
        [0.34, 0.25], // 14
        [0.40, 0.15], // 15 kiri atas
      ],
      start: 0,
    },
    // 1 — 7 titik, titik hijau atas tengah, 6 titik lurus ke bawah
    1: {
      points: [
        [0.50, 0.08], // 0 ← HIJAU (atas tengah)
        [0.50, 0.22], // 1
        [0.50, 0.36], // 2
        [0.50, 0.50], // 3
        [0.50, 0.64], // 4
        [0.50, 0.78], // 5
        [0.50, 0.92], // 6
      ],
      start: 0,
    },

    // 2 — 12 titik, start kiri bawah busur naik ke kanan-atas lalu turun ke baseline
    2: {
      points: [
        [0.70, 0.35], // 0 ← HIJAU
        [0.70, 0.20], // 1
        [0.64, 0.10], // 2
        [0.50, 0.06], // 3 atas tengah
        [0.36, 0.10], // 4
        [0.30, 0.20], // 5
        [0.32, 0.32], // 6
        [0.42, 0.44], // 7
        [0.54, 0.56], // 8
        [0.64, 0.68], // 9
        [0.72, 0.80], // 10
        [0.72, 0.92], // 11 baseline kanan
        [0.58, 0.92], // 12
        [0.44, 0.92], // 13
        [0.30, 0.92], // 14 baseline kiri
      ],
      start: 0,
    },

    // 3 — 12 titik, start kiri-atas dua busur ke kanan
    3: {
      points: [
        [0.62, 0.08], // 0 ← HIJAU (kanan atas)
        [0.50, 0.06], // 1 atas tengah
        [0.38, 0.12], // 2
        [0.34, 0.24], // 3
        [0.40, 0.36], // 4
        [0.52, 0.42], // 5 tengah kanan atas ← titik balik
        [0.52, 0.52], // 6 tengah kanan bawah ← titik balik
        [0.40, 0.58], // 7
        [0.34, 0.70], // 8
        [0.38, 0.82], // 9
        [0.50, 0.90], // 10 bawah tengah
        [0.62, 0.86], // 11 kanan bawah
      ],
      start: 0,
    },
    // 4 — 13 titik
    4: {
      points: [
        [0.28, 0.55], // 0 ← HIJAU
        [0.38, 0.55], // 1 ← geser kiri
        [0.48, 0.55], // 2 ← geser kiri dari 0.52
        [0.60, 0.55], // 3 ← geser kiri
        [0.72, 0.55], // 4
        [0.64, 0.42], // 5
        [0.56, 0.28], // 6
        [0.48, 0.16], // 7
        [0.40, 0.06], // 8
        [0.38, 0.20], // 9 ← naik sedikit biar jarak ke 10 lebih dekat
        [0.38, 0.38], // 10 ← BARU
        [0.38, 0.72], // 11
        [0.38, 0.90], // 12
      ],
      start: 0,
    },

    5: {
      points: [
        [0.32, 0.08], // 0 ← HIJAU
        [0.44, 0.08],
        [0.56, 0.08],
        [0.68, 0.08],
        [0.68, 0.20],
        [0.68, 0.33],
        [0.68, 0.44],
        [0.56, 0.40],
        [0.42, 0.44],
        [0.34, 0.56],
        [0.34, 0.70],
        [0.44, 0.82],
        [0.58, 0.88],
        [0.70, 0.80],
      ],
      start: 0,
    },

    6: {
      points: [
        [0.40, 0.15], //1
        [0.50, 0.11], //2 ← HIJAU (atas tengah)
        [0.60, 0.15], //3 kanan atas          ←→ 15 [0.40, 0.15]
        [0.66, 0.25], //4 kanan atas-tengah   ←→ 14 [0.34, 0.25]
        [0.68, 0.37], //5 kanan tengah-atas   ←→ 13 [0.32, 0.37]
        [0.68, 0.50], //6 kanan tengah        ←→ 12 [0.32, 0.50]
        [0.68, 0.63], //9
        [0.66, 0.75], //10 awal - tetap
        [0.62, 0.87], //11
        [0.50, 0.93], //12
        [0.38, 0.87], //13
        [0.30, 0.75], //14
        [0.30, 0.63], //15
        [0.38, 0.53], //16
        [0.50, 0.54], //17
        [0.62, 0.57], //18
        [0.68, 0.63], //19 akhir - tetap
      ],
      start: 0,
    },

    7: {
      points: [
        [0.70, 0.08], // 0 ← HIJAU
        [0.60, 0.08], // 1
        [0.50, 0.08], // 2
        [0.40, 0.08], // 3
        [0.30, 0.08], // 4
        [0.36, 0.22], // 5
        [0.42, 0.38], // 6
        [0.46, 0.56], // 7
        [0.50, 0.76], // 8
        [0.52, 0.92], // 9
      ],
      start: 0,
    },

    8: {
      points: [
        [0.50, 0.50], // 0  ← HIJAU, persilangan tengah
        [0.62, 0.42], // 1  kanan tengah-atas
        [0.65, 0.30], // 2  kanan atas
        [0.62, 0.20], // 3  kanan atas
        [0.50, 0.16], // 4  puncak atas
        [0.38, 0.20], // 5  kiri atas
        [0.35, 0.30], // 6  kiri atas
        [0.38, 0.42], // 7  kiri tengah-atas
        [0.50, 0.50], // 8  balik ke persilangan

        [0.62, 0.58], // 9  kiri tengah-bawah
        [0.65, 0.70], // 10 kiri bawah
        [0.62, 0.80], // 11 kiri bawah
        [0.50, 0.84], // 12 dasar bawah
        [0.38, 0.80], // 13 kanan bawah
        [0.35, 0.70], // 14 kanan bawah
        [0.38, 0.58], // 15 kanan tengah-bawah

        [0.50, 0.50], // 16 tutup ke persilangan
      ],
      start: 0,
    },

    9: {
      points: [
        [0.38, 0.17], //9  
        [0.50, 0.11], //8
        [0.62, 0.17], //7
        [0.70, 0.29], //6
        [0.70, 0.41], //5
        [0.62, 0.51], //4
        [0.50, 0.50], //3
        [0.38, 0.47], //2
        [0.32, 0.41], //1 awal
        [0.34, 0.29], //10
        [0.38, 0.17], //9      
        [0.34, 0.29], //10
        [0.32, 0.41], //11
        [0.32, 0.54], //12
        [0.32, 0.67], //13
        [0.34, 0.79], //14 
        [0.40, 0.89], //15
        [0.50, 0.93], //16 ← HIJAU
        [0.60, 0.89], //17 akhir
      ],
      start: 0,
    },
  }

  // ─── Numbers array ─────────────────────────────────────────────────────────
  const numbers = [
    { name: NAMES[0], gestureType: 'oval', color: '#FFD93D', strokes: generateFromGuide(0), direction: 'Mulai dari atas-kiri, oval searah jarum jam ⟳' },
    { name: NAMES[1], gestureType: 'line_down', color: '#FF6B35', strokes: generateFromGuide(1), direction: 'Tarik garis lurus ke bawah ↓' },
    { name: NAMES[2], gestureType: 'arc_down_right', color: '#FF6B9D', strokes: generateFromGuide(2), direction: 'Busur atas, serong kiri-bawah, geser kanan →' },
    { name: NAMES[3], gestureType: 'double_arc', color: '#A855F7', strokes: generateFromGuide(3), direction: 'Dua busur ke kanan ↗↘' },
    { name: NAMES[4], gestureType: 'angle_vert', color: '#4ECDC4', strokes: generateFromGuide(4), direction: 'Diagonal + crossbar + stem ↓' },
    { name: NAMES[5], gestureType: 'hook_right', color: '#95E06C', strokes: generateFromGuide(5), direction: 'Bar kiri, turun, belly kanan ↙↗' },
    { name: NAMES[6], gestureType: 'loop_tail', color: '#FF4757', strokes: generateFromGuide(6), direction: 'Dari kiri-atas, turun, loop ↶' },
    { name: NAMES[7], gestureType: 'horiz_diag', color: '#FFA502', strokes: generateFromGuide(7), direction: 'Horizontal lalu serong kiri-bawah ↘' },
    { name: NAMES[8], gestureType: 'double_loop', color: '#2ed573', strokes: generateFromGuide(8), direction: 'Dua lingkaran terhubung ∞' },
    { name: NAMES[9], gestureType: 'circle_tail', color: '#1e90ff', strokes: generateFromGuide(9), direction: 'Lingkaran atas lalu ekor ke bawah ○↓' },
  ];

  // ─── Public API ────────────────────────────────────────────────────────────

  function getGuidePoints(numIdx) {
    const data = GUIDE_DATA[numIdx];
    if (!data) return [];
    return data.points;
  }

  function getStartIndex(numIdx) {
    const data = GUIDE_DATA[numIdx];
    return data ? data.start : 0;
  }

  return {
    list: numbers,
    getGuidePoints,
    getStartIndex,
    count: numbers.length,
  };

})();
