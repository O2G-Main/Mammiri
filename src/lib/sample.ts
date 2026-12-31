import fotoYasir from '@/assets/foto-yasir.jpg'
import type { Field, HistoryEntry, Notice, User, WindReport } from '@/lib/types'

// Semua data di sini contoh tampilan. Ganti begitu akun, BMKG, dan model tersambung.
export const user: User = { name: 'Yasir', photo: fotoYasir }

export const wind: WindReport = {
  location: 'Moncongloe, Maros',
  time: new Date(2026, 11, 30, 13, 0),
  speedKmh: 8,
  fromDeg: 315,
  tempMin: 24,
  tempMax: 31,
  flowering: new Date(2027, 1, 12),
  watchDeg: 315,
}

// Kelas risikonya sudah dicocokkan dengan aturan.nilai_risiko untuk angka-angka ini.
// windShare dihitung dari NASA POWER di Moncongloe: jam 09.00-15.00, 7 hari sejak tetangga berbunga, 2022-2026.
export const fields: Field[] = [
  // Batasnya dijiplak dari citra satelit di Moncongloe, bukan lahan mitra yang sebenarnya.
  {
    name: 'Petak Utara',
    risk: 'tinggi',
    planting: new Date(2026, 11, 19),
    flowering: new Date(2027, 1, 12),
    outline: [
      [-5.121005, 119.569745],
      [-5.121101, 119.569976],
      [-5.121229, 119.57019],
      [-5.121347, 119.570421],
      [-5.121603, 119.570271],
      [-5.121902, 119.57011],
      [-5.121795, 119.569976],
      [-5.121656, 119.569788],
      [-5.121475, 119.569563],
      [-5.121315, 119.569595],
      [-5.121154, 119.56967],
    ],
    neighbors: [
      {
        name: 'Tetangga barat laut',
        planting: new Date(2026, 11, 18),
        flowering: new Date(2027, 1, 11),
        windShare: 0.82,
        outline: [
          [-5.12016, 119.569096],
          [-5.120225, 119.569252],
          [-5.120321, 119.569439],
          [-5.120379, 119.569573],
          [-5.12055, 119.56952],
          [-5.12078, 119.569434],
          [-5.120727, 119.569252],
          [-5.120652, 119.569064],
          [-5.12062, 119.568951],
          [-5.120417, 119.56901],
        ],
      },
      {
        name: 'Tetangga timur laut',
        planting: new Date(2026, 11, 25),
        flowering: new Date(2027, 1, 18),
        windShare: 0,
        outline: [
          [-5.12016, 119.570469],
          [-5.120107, 119.570539],
          [-5.120176, 119.570727],
          [-5.120299, 119.570979],
          [-5.120444, 119.570915],
          [-5.120577, 119.570834],
          [-5.120663, 119.570732],
          [-5.12078, 119.570673],
          [-5.120657, 119.570459],
          [-5.12055, 119.570271],
          [-5.120353, 119.570367],
        ],
      },
    ],
  },
  {
    name: 'Petak Tengah',
    risk: 'sedang',
    planting: new Date(2026, 11, 23),
    flowering: new Date(2027, 1, 16),
    outline: [
      [-5.122741, 119.569799],
      [-5.122832, 119.570029],
      [-5.122992, 119.570271],
      [-5.123153, 119.570539],
      [-5.123313, 119.57078],
      [-5.123436, 119.570818],
      [-5.123863, 119.570743],
      [-5.123665, 119.570459],
      [-5.123452, 119.570163],
      [-5.123238, 119.569895],
      [-5.123115, 119.569767],
    ],
    neighbors: [
      {
        name: 'Tetangga barat',
        planting: new Date(2026, 11, 21),
        flowering: new Date(2027, 1, 14),
        windShare: 0.84,
        outline: [
          [-5.123088, 119.568152],
          [-5.123131, 119.568501],
          [-5.123222, 119.568581],
          [-5.123505, 119.568565],
          [-5.123543, 119.568366],
          [-5.123527, 119.568168],
          [-5.123302, 119.568146],
        ],
      },
      {
        name: 'Tetangga timur laut',
        planting: new Date(2026, 11, 28),
        flowering: new Date(2027, 1, 21),
        windShare: 0,
        outline: [
          [-5.122372, 119.571199],
          [-5.12234, 119.57129],
          [-5.122388, 119.571424],
          [-5.122581, 119.571387],
          [-5.122768, 119.571344],
          [-5.122976, 119.571317],
          [-5.122976, 119.571193],
          [-5.12296, 119.57107],
          [-5.122768, 119.571097],
          [-5.122581, 119.571156],
        ],
      },
    ],
  },
  {
    name: 'Petak Selatan',
    risk: 'rendah',
    planting: new Date(2027, 0, 1),
    flowering: new Date(2027, 1, 25),
    outline: [
      [-5.125471, 119.568983],
      [-5.125535, 119.569198],
      [-5.12561, 119.569386],
      [-5.12576, 119.56937],
      [-5.12608, 119.569305],
      [-5.12608, 119.569064],
      [-5.126059, 119.568796],
      [-5.125984, 119.568635],
      [-5.12576, 119.568715],
      [-5.125573, 119.568833],
    ],
    neighbors: [
      {
        name: 'Tetangga timur',
        planting: new Date(2026, 11, 20),
        flowering: new Date(2027, 1, 13),
        windShare: 0,
        outline: [
          [-5.125503, 119.571548],
          [-5.125546, 119.571773],
          [-5.1256, 119.571966],
          [-5.12584, 119.571923],
          [-5.12608, 119.571848],
          [-5.126198, 119.5718],
          [-5.126161, 119.571558],
          [-5.126107, 119.57137],
          [-5.125867, 119.571451],
        ],
      },
    ],
  },
]

export const history: HistoryEntry[] = [
  { date: new Date(2026, 11, 30, 6), plot: 'Petak Utara', event: 'Ramalan bunga jadi 12 Feb' },
  { date: new Date(2026, 11, 23, 9), plot: 'Petak Tengah', event: 'Risiko sedang', risk: 'sedang' },
  { date: new Date(2026, 11, 23, 8), plot: 'Petak Tengah', event: 'Tanam dicatat' },
  { date: new Date(2026, 11, 19, 9), plot: 'Petak Utara', event: 'Risiko tinggi', risk: 'tinggi' },
  { date: new Date(2026, 11, 19, 8), plot: 'Petak Utara', event: 'Tanam dicatat' },
]

// Tanggal dan angkanya sama dengan `fields` dan `history` di atas.
export const notices: Notice[] = [
  {
    date: new Date(2026, 11, 30, 6),
    title: 'Ramalan bunga berubah',
    detail: 'Petak Utara sekarang diperkirakan berbunga 12 Feb.',
    unread: true,
  },
  {
    date: new Date(2026, 11, 23, 9),
    title: 'Petak Tengah berisiko sedang',
    detail: 'Jagung tetangga berbunga 14 Feb, 2 hari sebelum petakmu.',
    risk: 'sedang',
    unread: false,
  },
  {
    date: new Date(2026, 11, 19, 9),
    title: 'Petak Utara berisiko tinggi',
    detail: 'Jagung tetangga berbunga 11 Feb, 1 hari sebelum petakmu.',
    risk: 'tinggi',
    unread: false,
  },
]
