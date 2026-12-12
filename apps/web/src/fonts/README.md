# Self-hosted fonts

Both faces are committed with their licences so the app never calls a font CDN
and a build works without network access.

| Token            | Family              | File                        | Upstream                                                 | Licence                          |
| ---------------- | ------------------- | --------------------------- | -------------------------------------------------------- | -------------------------------- |
| `--font-body`    | Inter (variable)    | `inter/Inter.var.ttf`       | <https://github.com/google/fonts/tree/main/ofl/inter>    | SIL OFL 1.1 (`inter/OFL.txt`)    |
| `--font-heading` | Fraunces (variable) | `fraunces/Fraunces.var.ttf` | <https://github.com/google/fonts/tree/main/ofl/fraunces> | SIL OFL 1.1 (`fraunces/OFL.txt`) |

Fetched 2026-12-09 from the `google/fonts` repository (OFL directory). The OFL
permits redistribution in this repository; the licence text travels with each
family and neither face is sold on its own. `src/fonts/fonts.ts` wires them
through `next/font/local`, which fingerprints the files and emits the
`--font-body-face` / `--font-heading-face` variables that `app/tokens.css`
consumes.
