# Studio CAD Pesawat RC (Aerodinamik, Struktur Hibrid & Pelan Potongan)

Aplikasi web makmal maya (*client-side*) untuk membantu pelajar kejuruteraan dan peminat aeromodeling mereka bentuk pesawat kawalan jauh (RC) berasaskan **Foamboard / EVA Board** dan **struktur hibrid (Rasuk Aluminium / Karbon / Kayu)** secara menyeluruh — bermula daripada analisis aerodinamik, kestabilan longitudinal, kekuatan struktur sayap, imbangan Pusat Graviti (CG), sehingga pelan potongan 2D (`.SVG` / A4 Tiled) dan eksport CAD 3D (`.STEP` / `.STL`).

## Ciri Utama
- **Enjin Aerodinamik & Kestabilan Bersepadu:** Prandtl Lifting-Line Theory (LLT) 20-stesen dengan sokongan **Monoplane (High/Mid/Low)** dan **Biplane** (faktor gangguan Munk & *N-Struts*), pengiraan *Neutral Point* (NP), *Static Margin* (SM%), *Wing Loading*, dan *Cubic Wing Loading*.
- **Enjin Struktur Hibrid:** Gabungan bebas kulit (*Foamboard 5mm, EVA 5mm, Depron 6mm, EPP*) dan rasuk utama (**Rasuk Aluminium 6061**, Tiub/Jalur Karbon, Kayu Spruce, Jalur Foam). Mengira momen lenturan pangkal sayap, tegasan lenturan maksimum, *Safety Factor*, dan pesongan hujung sayap.
- **Imbangan Kuasa & CG Masa Nyata:** Pemilihan Motor, *Propeller*, Bateri LiPo, dan ESC berserta *slider* kedudukan bateri yang menggerakkan bateri 3D serta titik CG secara langsung relatif kepada NP.
- **Pelan Potongan Bengkel 2D (`.SVG` & A4 Tiled):** Skala 1:1 lengkap dengan kod warna **Potong Penuh (Merah)**, **Kelar 50% / Lipat (Biru putus-putus)**, dan **Bevel 45° Engsel (Hijau)** serta slot potongan rasuk pada setiap *rib*.
- **Eksport 3D & Laporan Pembelajaran:** Eksport `.STEP` Multi-Body (melalui OpenCascade/Replicad Web Worker), `.STL` pantas, dan Laporan Kejuruteraan & Pembelajaran Kendiri `.html` luar talian sedia cetak A4.

## Pembangunan & Deploy ke Vercel
```bash
npm install
npm run dev
```
Untuk *deploy* ke Vercel, muat naik folder ini ke repositori GitHub dan import terus ke Vercel (rangka kerja dikesan automatik sebagai **Vite**, arahan *build*: `npm run build`, direktori output: `dist`).
