# Clinic website fonts

Self-hosted (the Google Fonts loader has broken Vercel builds before; see
`components/landing/landing-fonts.ts`). Each file is the upstream font from
<https://github.com/google/fonts>, subset to Arabic + Latin and compressed to
WOFF2. All are licensed under the SIL Open Font License 1.1.

| File                        | Family                                    |
| --------------------------- | ----------------------------------------- |
| `Alexandria-var.woff2`      | Alexandria (wght 100–900)                 |
| `BalooBhaijaan2-var.woff2`  | Baloo Bhaijaan 2 (wght 400–800)           |
| `IBMPlexSansArabic-*.woff2` | IBM Plex Sans Arabic (400, 500, 600, 700) |
| `MarkaziText-var.woff2`     | Markazi Text (wght 400–700)               |
| `NotoNaskhArabic-var.woff2` | Noto Naskh Arabic (wght 400–700)          |
| `ReadexPro-var.woff2`       | Readex Pro (wght 160–700)                 |
| `Rubik-var.woff2`           | Rubik (wght 300–900)                      |
| `Tajawal-*.woff2`           | Tajawal (400, 500, 700)                   |

The pairs offered in the editor are listed in `lib/site/font-pairs.ts`.
