# Testing Checklist

Use this checklist to verify all functional, security, and UI requirements before going live.

## 1. Automated Unit Tests
- [ ] Run `npm test` and confirm all validation and export tests pass.

## 2. Public Registration Flow (`/`, `/events/:slug`)
- [ ] **Open Registrations (`/`):** Seeded `ZERO HOUR` event appears with `Open` badge, `100 of 100` seats remaining, and a working `Register` button.
- [ ] **Duplicate Email Blocking:** Register with `test@example.com` and Roll No `2024PE0001`. Submit again with `TEST@example.com` and a different Roll No `2024PE0002` → blocked with clear duplicate email error.
- [ ] **Duplicate Roll No / PRN Blocking:** Submit with a new email `other@example.com` and existing Roll No `2024pe0001` → blocked with clear duplicate Roll No / PRN error.
- [ ] **Exact Seat-Cap Boundary:** In `/admin`, set `max_seats` to `1` (or equal to current count + 1). Submit one valid registration → succeeds. Submit another → blocked with `All seats for this event have been filled`, and `Full` badge appears on `/`.
- [ ] **Closed Form / Passed Deadline:** Toggle `Accepting Responses` off (`is_open = false`) or set `registration_deadline` in the past → form disables submission and displays `Closed` status.
- [ ] **Gated WhatsApp & Contest Link Reveal:** Verify that before submitting, `whatsapp_group_link` and `external_link` are NOT returned by `public_events` in the Network tab. After successful `submit_registration`, both buttons + copy action appear on the confirmation screen.

## 3. Admin Console (`/admin/login`, `/admin`)
- [ ] **Route Protection:** Visiting `/admin` while signed out redirects to `/admin/login`.
- [ ] **Event Manager:** Create a new event (`+ New Event`), edit its metadata, duplicate an event (`Duplicate`), and delete a test event (`Delete`).
- [ ] **Form Builder:** Add fields of all 7 types (Short Text, Paragraph, Email, Phone, Dropdown, Radio, Checkboxes), reorder Up/Down, duplicate a field, rename a label, and verify existing responses still map cleanly via immutable `id`.
- [ ] **Delete Field Warning:** Attempt to delete a field on an event with existing responses → confirmation warning appears before removal.
- [ ] **Form Preview:** Toggle `Preview Form` inside Form Builder and verify it matches the student-facing `/events/:slug` form.
- [ ] **Responses Tab:** Search responses, edit a typo in a row, delete a test row, and verify choice summary bars update.
- [ ] **Export `.xlsx` & `.csv`:** Click `Export .xlsx` and `Export CSV`; verify dynamic `answers` are flattened into clean column headers using field labels.
- [ ] **Share / QR Tab:** Copy `/events/:slug` link and click `Download QR PNG`; scan the downloaded QR code to verify it opens the registration form.

## 4. Security (Non-Admin RLS Check)
- [ ] While signed out (anon key only), attempt `supabase.from('registrations').select('*')` or `supabase.from('events').select('*')` in browser devtools → blocked by PostgreSQL RLS / revoked anon permissions.

## 5. Mobile Layout
- [ ] Test `/` and `/events/:slug` at `375px` width (iPhone SE / mobile viewport): no horizontal overflow, ≥44px tap targets on inputs/radios/checkboxes/buttons, readable typography.
