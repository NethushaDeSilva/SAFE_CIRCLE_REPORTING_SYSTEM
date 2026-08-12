# SafeCircle

A progressive web app for reporting community incidents and coordinating emergency
response. Members of the public file reports from their phone; dispatchers triage and
assign response units; responders update status from the field; administrators manage
users and produce reports.

**Live URL:** _<!-- TODO: paste your Firebase Hosting URL here after deploying -->_

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Running it locally](#running-it-locally)
- [Environment variables](#environment-variables)
- [Firebase setup](#firebase-setup)
- [Roles and access](#roles-and-access)
- [Deployment](#deployment)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [Credits](#credits)

---

## Features

- **Full CRUD on incidents** — reporters create and edit their own reports, staff update
  status and assignment, administrators delete.
- **Real-time updates** — screens subscribe to Firestore with `onSnapshot`, so a
  dispatcher's assignment appears on the reporter's device immediately.
- **Role-based access** — four roles, enforced both in the UI and in Firestore security
  rules.
- **Installable PWA** — service worker, web app manifest, and an install button that
  appears when the browser reports the app is installable.
- **Offline shell** — the app opens without a network connection, and a banner explains
  that reports cannot be sent until the connection returns.
- **Skeleton loaders** — placeholder shapes while data loads, so the layout does not jump.
- **Device APIs** — geolocation to tag an incident with its coordinates, and web
  notifications to confirm a report was filed.
- **Light / dark / system theme** — follows the OS preference by default.
- **Image uploads** — incident photos are stored on Cloudinary and delivered resized and
  format-optimised per device.
- **PDF export** — administrators and dispatchers can export incident reports.

## Tech stack

| Concern         | Choice                                  |
| --------------- | --------------------------------------- |
| Build tool      | Vite                                    |
| UI              | React 19 (function components + hooks)  |
| Routing         | React Router                            |
| Styling         | Tailwind CSS v4 (utility-first)         |
| Auth & database | Firebase Authentication, Cloud Firestore|
| Image hosting   | Cloudinary                              |
| Hosting         | Firebase Hosting                        |
| Icons           | lucide-react                            |
| PDF export      | jsPDF + jspdf-autotable                 |

## Running it locally

Requires Node.js 20 or newer.

```bash
git clone <your-repo-url>
cd Incident_Reporting_System

npm install

cp .env.example .env    # then fill in the values — see below
npm run dev             # http://localhost:5173
```

Other scripts:

```bash
npm run build     # production build into dist/
npm run preview   # serve the production build locally
npm run lint      # ESLint
```

> **Note:** the service worker is registered only in production builds. During
> `npm run dev` a cached shell would sit in front of Vite's hot module replacement and
> changes would appear not to take effect. To test PWA behaviour, run
> `npm run build && npm run preview`.

## Environment variables

No credentials are committed to this repository. Copy `.env.example` to `.env` and fill
in your own values; `.env` is git-ignored.

| Variable                            | Where to find it                                          |
| ----------------------------------- | --------------------------------------------------------- |
| `VITE_FIREBASE_API_KEY`             | Firebase console → Project settings → General → Your apps  |
| `VITE_FIREBASE_AUTH_DOMAIN`         | same                                                       |
| `VITE_FIREBASE_PROJECT_ID`          | same                                                       |
| `VITE_FIREBASE_STORAGE_BUCKET`      | same                                                       |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | same                                                       |
| `VITE_FIREBASE_APP_ID`              | same                                                       |
| `VITE_CLOUDINARY_CLOUD_NAME`        | Cloudinary dashboard                                       |
| `VITE_CLOUDINARY_UPLOAD_PRESET`     | Cloudinary → Settings → Upload → Upload presets (unsigned) |

Vite only exposes variables prefixed with `VITE_` to client code, and inlines them at
build time. These values are readable by anyone using the app — that is normal for a
Firebase web client, which is precisely why **Firestore security rules, not config
secrecy, are what protect the data**. Keeping them in `.env` stops credentials being
committed to a public repository and lets each environment point at its own project.

If a variable is missing, the app throws a descriptive error at startup rather than
failing later with a confusing authentication message.

## Firebase setup

1. Create a Firebase project.
2. **Authentication** → enable the **Email/Password** provider.
3. **Firestore Database** → create a database.
4. Copy the web app config into `.env`.
5. Deploy the security rules:

   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

### Collections

**`users/{uid}`** — the document ID is the Firebase Auth UID.

| Field            | Type      | Notes                                             |
| ---------------- | --------- | ------------------------------------------------- |
| `fullName`       | string    |                                                   |
| `email`          | string    |                                                   |
| `mobile`, `dob`, `nic` | string | profile details                                |
| `role`           | string    | `reporter` / `dispatcher` / `paramedic` / `admin` |
| `status`         | string    | `Active` or `Inactive`                            |
| `responseUnitId` | string    | paramedics only                                   |
| `createdAt`      | timestamp |                                                   |

**`Incidents/{autoId}`**

| Field                        | Type      | Notes                                        |
| ---------------------------- | --------- | -------------------------------------------- |
| `incidentId`                 | string    | human-readable reference                     |
| `type`, `priority`, `description` | string |                                            |
| `status`                     | string    | `notAssigned` / `Open` / `In Progress` / `Resolved` / `Closed` |
| `reporterId`                 | string    | UID of the reporter — used by security rules |
| `assignedUserId`, `assigned` | string    | responder and unit name                      |
| `latitude`, `longitude`      | number    | from the Geolocation API                     |
| `imageUrls`                  | array     | Cloudinary delivery URLs                     |
| `statusHistory`              | array     | append-only audit trail                      |
| `createdAt`, `updatedAt`     | timestamp |                                              |

> The security model — how roles are enforced, what the rules allow, and the known
> limitations — is documented in [SECURITY.md](SECURITY.md).

## Roles and access

| Role         | Can do                                                              |
| ------------ | ------------------------------------------------------------------- |
| `reporter`   | File incidents, view and edit their own reports                     |
| `dispatcher` | View all incidents, assign response units                           |
| `paramedic`  | View active incidents, update status from the field                 |
| `admin`      | Everything, plus manage users and delete incidents                  |

**A user's role lives in their `users/{uid}` document and nowhere else.** It is never
derived from the email address: Firebase Auth allows open self-registration, so treating
an address like `admin@…` as proof of an admin role would let anyone grant themselves
administrator rights simply by choosing that email at sign-up. Public registration always
produces a `reporter`; only an existing admin can assign any other role, and
`firestore.rules` blocks users from editing their own `role` or `status` fields.

### Creating the first admin

A fresh project has no admin, so nobody can promote anyone. `firestore.rules` contains a
single bootstrap address for this:

```
function bootstrapAdminEmail() {
  return "admin@safecircle.lk";
}
```

1. Register an account with that exact email through the app's normal sign-up page.
2. Sign in — the rules grant it admin rights, so **Manage Users** is now reachable.
3. Create the remaining staff accounts from **Add User**, choosing each person's role.
4. Optionally change the bootstrap address to your own, or remove that function once real
   admin accounts exist.

## Deployment

The app is deployed to Firebase Hosting, which serves over HTTPS — a requirement for
service workers, installability, and the Geolocation API.

```bash
npm run build
firebase deploy --only hosting
```

`firebase.json` sets `dist` as the public directory and rewrites all routes to
`/index.html`, which is what lets React Router handle deep links: a request for
`/reporter/my-reports` returns the app shell, and the router then resolves the route
client-side instead of the host returning a 404.

To deploy rules and hosting together:

```bash
firebase deploy
```

## Architecture

### Global state — React Context

`src/Context/AppContext.jsx` provides one `AppProvider` at the root of the tree. It owns:

- the Firebase Auth session, via an `onAuthStateChanged` subscription set up in a
  `useEffect` whose cleanup unsubscribes;
- the signed-in user's Firestore profile (and therefore their role);
- the theme preference, persisted to `localStorage`.

Components read it with the `useApp()` hook. `AppContextBase.js` holds the context object
and the hook separately from the provider so that fast-refresh keeps working and so a
component importing the hook does not pull in the provider.

`RoleRoute` in `App.jsx` consumes the same context to guard routes: while `authLoading` is
true it renders a loading screen, then redirects unauthenticated visitors to the login
page and sends users to their own role's dashboard if they request another role's route.

### Data flow, Firebase → UI

Custom hooks own all Firestore access, so pages stay presentational:

```
Firestore  →  onSnapshot listener  →  useIncidents / useUsers  →  page component  →  UI
                     ↑                                                    │
                     └───────── incidentService / userService ────────────┘
                                    (create / update / delete)
```

`useIncidents` opens a listener with `onSnapshot` rather than polling with `getDocs`. The
listener holds an open channel, so the server pushes changes as they happen; the effect
returns the unsubscribe function so the listener is torn down on unmount. Writes go
through `src/services/`, and because the same listener is watching the collection, the
resulting change flows back into the UI automatically — the write path never has to
update local state itself.

### Data sources

- **Static config** — `src/Data/appConfig.json` holds brand details, incident types,
  priorities, statuses, and response units.
- **External API** — `useExternalAdvisory` fetches live release data from the GitHub REST
  API, with an `AbortController` so an in-flight request is cancelled on unmount.

### Styling

Tailwind v4, mobile-first: unprefixed utilities target the smallest screen and `sm:`,
`md:`, `lg:` layer on larger layouts. Brand colours are defined once as design tokens in
an `@theme` block in `src/index.css`, so every component references semantic names such as
`bg-brand-700` rather than a hex value, and rebranding is a change in one file.

Navigation adapts per breakpoint: a fixed bottom navigation bar on phones, a horizontal
top navigation from `md:` upward, and a footer that stacks on mobile and becomes columns
on tablet and desktop.

### PWA

- **`public/manifest.json`** — name, icons, theme colour, and `display: standalone`. This
  is what makes the app installable: the browser reads it to decide the app qualifies for
  a home-screen entry, and what icon and window treatment to use when launched.
- **`public/service-worker.js`** — precaches the app shell on install; serves navigation
  requests network-first with the cached shell as an offline fallback; serves fingerprinted
  build assets stale-while-revalidate. Firebase traffic is deliberately never cached, so
  auth tokens and incident data are never served stale.
- **`src/utils/pwa.js`** — registration, plus update handling so a new worker takes over
  without the user having to close every tab.
- **`src/hooks/useInstallPrompt.js`** — captures the `beforeinstallprompt` event so the
  install button can trigger the prompt from a user gesture. The button renders only when
  the browser has reported the app as installable.

## Project structure

```
public/            manifest, service worker, icons
src/
  Components/      reusable UI (RoleLayout, InstallButton, tables, error boundary)
  Context/         AppContext provider + useApp hook
  Data/            appConfig.json — static configuration
  Pages/           one component per route, grouped by role
  hooks/           useIncidents, useUsers, useInstallPrompt, usePagination, …
  services/        Firestore and Cloudinary write operations
  utils/           formatters, validation, role helpers, browser API wrappers
firestore.rules    server-side authorisation
```

## Credits

- [React](https://react.dev/), [Vite](https://vite.dev/), [Tailwind CSS](https://tailwindcss.com/)
- [Firebase](https://firebase.google.com/docs) — Authentication, Firestore, Hosting
- [lucide-react](https://lucide.dev/) — icon set (ISC licence)
- [jsPDF](https://github.com/parallax/jsPDF) — PDF export
- [Cloudinary](https://cloudinary.com/documentation) — image hosting and transformations
- App icons generated for this project; no third-party artwork is used.
