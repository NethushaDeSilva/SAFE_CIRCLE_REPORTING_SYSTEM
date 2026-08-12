# Security

How SafeCircle protects its data, and the reasoning behind each decision.

## Threat model

SafeCircle stores personal details (name, NIC, mobile, date of birth) and incident
reports that may include a location and photographs. The realistic risks are:

1. A signed-in user reading or editing data belonging to someone else.
2. A user granting themselves a higher role than they were given.
3. Credentials being committed to a public repository.
4. A stranger reading the database directly, bypassing the app.

Everything below addresses one of those four.

## The client is not a security boundary

Anything shipped to a browser can be read and modified by whoever is using it. Route
guards and hidden buttons are **user experience**, not security — a determined user can
call Firestore directly from the browser console.

For that reason every rule in `firestore.rules` is enforced **server-side by Firebase**,
and the client-side checks in `RoleRoute` merely avoid showing people screens they cannot
use. The two agree with each other, but only the server one is load-bearing.

## Roles cannot be self-assigned

Firebase Authentication allows open self-registration, so anyone can create an account
with any address whose mailbox they control. A role derived from the email address would
therefore be an open door: signing up as `admin@…` would grant administrator rights.

SafeCircle stores the role in the user's `users/{uid}` document instead:

- Public registration always produces `role: "reporter"`, enforced by the rule
  `string(request.resource.data.role).lower() == "reporter"` on create.
- Only an existing admin can set any other role.
- Users may edit their own profile, but the update rule rejects any write touching
  `role`, `status`, `uid` or `createdAt`, which is what prevents privilege escalation
  from the profile page.

A single bootstrap admin address exists so the first administrator can be created on a
fresh deployment. It should be changed to the deploying administrator's address, and can
be removed once a real admin account exists.

## Access control per collection

| Collection | Read | Write |
| --- | --- | --- |
| `users/{uid}` | Own document, or any admin. Dispatchers may list users to assign work. | Self-registration creates a reporter; admins manage the rest. Role/status locked against self-edit. |
| `Incidents/{id}` | Operational staff (admin, dispatcher, paramedic), the reporter who filed it, or the assigned responder. | Reporters create only in their own name (`reporterId == request.auth.uid`); staff update status and assignment; only admins delete. |
| anything else | denied | denied |

The final `match /{document=**} { allow read, write: if false; }` means a collection
added later is closed by default rather than open by default.

Deactivating a user (`status: "Inactive"`) removes all access without deleting the
account or its history.

## Rules are written defensively

Reading a field that does not exist raises an error inside a rule, and a rule that errors
denies the request. A user document missing `status` would therefore be locked out in a
way that is hard to distinguish from a genuine refusal. Fields are read with
`get("status", "")` so a missing field produces an empty string and a predictable denial.

## Credentials

No credentials are committed. Firebase and Cloudinary configuration is read from
environment variables (`.env`, git-ignored); `.env.example` documents the required names
with empty values.

Firebase web config is not secret — any browser client can read it — which is precisely
why the security rules, not config secrecy, protect the data. Keeping it in `.env` still
matters: it stops credentials entering a public git history, and lets each environment
target its own project.

Cloudinary uploads use an **unsigned upload preset**. No API secret reaches the browser.
The preset restricts uploads server-side, and the client additionally checks file type
and size for fast feedback.

## Transport and browser hardening

The app is served over HTTPS, which is also required for service workers and the
Geolocation API. `firebase.json` sets:

| Header | Purpose |
| --- | --- |
| `Content-Security-Policy` | Restricts where scripts, styles, images and network requests may come from, limiting the impact of injected markup. |
| `X-Content-Type-Options: nosniff` | Stops the browser guessing a file's type. |
| `X-Frame-Options: DENY` | Blocks framing, preventing clickjacking. |
| `Referrer-Policy` | Prevents leaking full URLs to third parties. |
| `Permissions-Policy` | Grants geolocation to this origin only; denies camera, microphone, payment and USB. |
| `Strict-Transport-Security` | Requires HTTPS on later visits. |

## Input handling

- Dates of birth and incident times are rejected if in the future.
- NIC numbers are validated and length-limited.
- Image uploads are restricted by MIME type and to 8 MB.
- React escapes interpolated values by default, and the app never uses
  `dangerouslySetInnerHTML`, so report text cannot inject markup.

## Error handling

Raw Firebase errors are mapped to plain wording before display
(`src/utils/errorMessages.js`), so internal codes and implementation details are not
surfaced. A permission denial is reported as a permission problem rather than as a crash.

## Known limitations

Honest scope notes for a student project:

- **Password reset relies on Firebase's email flow**; there is no additional
  verification step.
- **Email addresses are not verified**, so a user could register with an address that is
  not theirs. Only the bootstrap admin address is privileged, which limits the impact.
- **No rate limiting on report submission** beyond Firebase's own quotas.
- **Incident photographs are public by URL.** Cloudinary delivery URLs are unguessable
  but not access-controlled; signed URLs would be needed for genuinely private media.
- **No audit log of administrator actions.** Incident status changes are recorded in
  `statusHistory`, but user role changes are not.

## Reporting a problem

This is a university coursework project. Security concerns should be raised with the
repository owner through GitHub issues.
