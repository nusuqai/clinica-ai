# Clinica — staff mobile app

The clinic dashboard on a phone, for clinic managers, staff and doctors. Arabic-first (RTL) with English, light and dark themes.

Built from [nova-expo-template](https://github.com/MahmoudSalah619/nova-expo-template) v5.0.0 (commit `7909b55`) (Expo SDK 58, React Native 0.88, React 19.3) and lives in `apps/mobile` of the Clinica monorepo.

> **Status: UI on dummy data.** Every screen reads and writes through RTK Query hooks, but the requests are answered by an in-app dummy-data layer (`apis/mocks/`) until the Nest API exists. Changes you make (book, edit, cancel…) live in memory until the app reloads.

## Run it

```bash
cd apps/mobile
npm install
npx expo start          # press i / a, or scan with a development build
```

Set the API host in `.env` (defaults to `http://localhost:4000`):

```
EXPO_PUBLIC_API_URL=https://api.example.com
```

### Sign in with dummy data
Any email and password work. The email picks the role:

| Email contains | Signs in as |
| --- | --- |
| `doctor` | د. أحمد سامي — doctor shell |
| `staff` | رحاب عادل — receptionist (staff role with limited permissions) |
| anything else | هاني مراد — clinic admin |

In development builds the login screen also has **Preview as admin / doctor** one-tap buttons.

### Switching to the real API
1. In `apis/index.ts`, restore `baseQuery: baseQueryWithReauth` and remove the `mockBaseQuery` line and import.
2. Delete `apis/mocks/`, `utils/devPreviewSession.ts` and the two preview buttons in `components/features/auth/screens/Login`.
3. Set `EXPO_PUBLIC_API_URL`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm start` | Expo dev server |
| `npm run lint` / `lint:fix` | ESLint + Prettier |
| `npx tsc --noEmit` | Type check |
| `npm run test:ci` | Jest + React Native Testing Library |
| `npm run g` | Plop generators (screen, component, service…) |
| `npm run build:dev` / `build:staging` / `build:prod` | EAS builds |

## How it is organised

```
app/                      expo-router routes — thin re-exports of feature screens
  (auth)/                 login, forgot password
  (main)/admin/           tab shell for ADMIN and STAFF (home, appointments, inbox, patients, more)
  (main)/doctor/          tab shell for DOCTOR (home, appointments, patients, schedule, more)
  (main)/<feature>/       stacks pushed from the tabs (patients/[id], operations, catalog…)
apis/
  index.ts                RTK Query base: Bearer auth, refresh on 401, Accept-Language
  @types/                 types shared by every feature (ids, dates, money, enums, pagination)
  services/<feature>/
    index.ts              endpoints injected into the base api + generated hooks
    types.ts              that feature's request/response types
components/
  features/<feature>/     screens/, components/, hooks/ and a barrel per feature
  shared/ui|layout|wrappers  the design kit (Text, Button, ListRow, Badge, QueryState, sheets…)
constants/                Clinica colour tokens (light/dark), fonts, spacing, status meta
locale/                   ar.json (default) and en.json
utils/permissions.ts      role + permission helpers mirroring lib/permissions.ts on the web
```

Template conventions in `.agents/rules/` apply (screen structure, styles files, translation keys, icons, API services).

### Roles and permissions
- **ADMIN** — every permission, plus Team and Team assistant.
- **STAFF** — the permission keys of their clinic role (`messages`, `appointments`, `patients`, `reports`…). Tabs and menu items they can't use are hidden.
- **DOCTOR** — the doctor shell: their appointments, patients, schedule, operations and WhatsApp.

## Integrating the API

The client expects:

- Base URL `${EXPO_PUBLIC_API_URL}/api`.
- `POST /auth/login` → `{ accessToken, refreshToken, user }`, `GET /auth/me`, `POST /auth/refresh { refreshToken }`, `POST /auth/logout`, `POST /auth/forgot-password`.
- `Authorization: Bearer <accessToken>`; a 401 triggers one refresh, then sign-out if it fails.
- Paginated lists return `{ count, next, previous, pages_number, results }` and take `?page=`.
- Errors as Nest's `{ message: string | string[] }` (also handles `detail` / field maps) — shown as toasts for mutations only.

Endpoint paths in `apis/services/*/index.ts` are the proposed contract; adjust them to the Nest controllers as they land. The screens only use the generated hooks, so they shouldn't need to change.
