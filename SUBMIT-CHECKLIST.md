# Night Shift — sisa langkah submit (BELUM submit)

Deadline: 23 Des 2026 23:59 IST = 24 Des 2026 01:29 WIB.
Scaffold lokal + tes resume: selesai di folder ini (fallback mode, tanpa
install domain baru dari VM utama).

| # | Langkah | Estimasi | Catatan |
| --- | --- | --- | --- |
| 1 | Tirion: daftar/akses + API key, isi `.env`, verifikasi crew jalan dengan Tirion | 30–60 mnt | Domain baru → lewat satpam, bukan VM utama |
| 2 | Omega: `npm install` (`@future-agi/omega-core`) via satpam, cek ekspor sdk/memory versi terpasang, wire `src/omega.js` TODO ke konstruktor aslinya, tes ulang resume | 45–90 mnt | Jangan tebak API; baca README paket terpasang dulu |
| 3 | Repo GitHub publik (dibuat selama hackathon): init, commit, push | 15–30 mnt | `.env`, `runs/`, `state/` sudah gitignored |
| 4 | SonarQube Cloud: buat proyek, isi `sonar.organization/projectKey`, scan, perbaiki sampai quality gate pass | 30–60 mnt | `sonar-project.properties` sudah siap |
| 5 | Run log agent mandiri >=6 jam: jalankan crew target repo nyata interval lambat, simpan `runs/<runId>.log` | 6 jam wall-clock (jalan sendiri) | **Mulai paling awal** — ini jalur kritis vs deadline 01:29 WIB; dari 15:37 WIB sisa ±9,9 jam, jadi run harus start sebelum ±19:29 WIB |
| 6 | Demo video <=3 menit incl. pull-the-plug resume (`node test/pull-the-plug.mjs` / `npm run demo` + kill -9 + restart + morning report) | 30–45 mnt | Skrip demo ada di README |
| 7 | Feedback form + submit form hackathon (link repo, video, bukti SonarQube, run log) | 15–30 mnt | Cek ulang syarat resmi saat submit |

Total kerja aktif: ±2,5–4,5 jam + 6 jam run mandiri (paralel).
Urutan aman: 5 (start run) → 3 → 1 → 2 → 4 → 6 → 7.
