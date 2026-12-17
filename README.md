# VCF CONNECT · Phase 1

Faith. Friends. Purpose.

VCF CONNECT uses React, TypeScript, Tailwind, Lucide, and Supabase. The default Make view is a labeled design preview with fictional events and in-memory interactions. **Preview mode →** (or **Demo** on a phone) opens the live welcome page. No preview registration or activity interest is sent to the database.

## Development Supabase setup

1. Connect a development project in Make. The generated `utils/supabase/info.tsx` supplies the project URL and browser-safe anon key. Outside Make, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to your development project's URL and publishable (or anon) key. Never set a service-role key as a `VITE_` variable.
2. In the development project's SQL Editor, run [`supabase/migrations/20260601000000_vcf_phase_one.sql`](supabase/migrations/20260601000000_vcf_phase_one.sql) once, or apply it using your Supabase CLI migration workflow. Connecting the project doesn't apply this migration. It creates the schema and seven departments, but no fictional members, events, or announcements are inserted into the live database.
3. In Supabase Authentication, enable email/password and email confirmation. Set the site URL and allow the exact app URL(s) users will return to after confirmation. Use test accounts only; verify outbound email before testing registration.
4. Sign in and complete the adult-only test onboarding. From the SQL Editor, bootstrap the first administrator using the account UUID copied from **Authentication → Users**. Never expose this operation in the client:

   ```sql
   insert into public.user_roles (user_id, role)
   values ('<verified-test-account-uuid>', 'admin');
   ```

5. Reload the app and open **Leadership**. Create an event, announcement, or Vibe activity as a draft, then publish it. For a department leader, assign the `department_leader` role in **Access** and a leader assignment for that department under **Departments**.

## Architecture and safeguarding

- Auth users own their private profiles and registrations. Roles are separate from profiles; profile owners cannot write roles. Leadership decisions are enforced in PostgreSQL using RLS and scoped functions, not just by hiding UI. Staff see onboarded profiles; department leaders see only the names on their assigned event rosters.
- Departments own events, announcements, and activities. Events link to registrations; attendance references the exact registration. Registration takes an event-row lock for capacity checks, and duplicate registration does not issue duplicate notifications. Leadership can record attendance, and registration confirmation or relevant event changes appear in the member’s in-app notifications.
- Only published event information is public. Announcements and Vibe activities require a signed-in account in live mode. There is no public member information, messaging, tracking, real-minor onboarding, user media upload, or Supabase Storage bucket in this phase. Bundled images are illustrative.
- Before production use, confirm church safeguarding and guardian consent procedures, define access reviews and retention/deletion policy, review privacy notices, and test the live service with fictional records. Later phases should use separate private submission tables and narrowly scoped access policies for prayer requests and testimony consent, rather than adding sensitive fields to profiles.

## Build, deploy, and verify

Run `pnpm install`, then `pnpm exec tsc --noEmit && pnpm build`. Deploy `dist/` on an HTTPS static host. Set `VITE_VCF_DEFAULT_MODE=live` at build time to land on the public welcome page rather than the design preview. The manifest and app icons ship with the build. The production service worker caches only the static offline fallback, not member pages, API responses, or submitted data. In a deployed Android Chromium browser, use **Install app** or **Add to Home screen** in the browser menu and verify the offline fallback after the first online visit.

Before moving to Phase 2, test the hosted app at phone and desktop widths:

1. As a visitor, open a published event link without an account. Verify drafts and announcements do not appear.
2. As a test member, confirm email, complete onboarding, register for an event, and verify the registration and notification survive a reload. Test the capacity limit with two accounts, cancellation, and denial of leadership access.
3. As a department leader, create a draft and check a registered member into an assigned published event. Verify publishing and access to another department’s roster are denied. As an administrator, publish a draft and verify it becomes visible.
4. Check keyboard and screen-reader navigation, visible focus, installability and the offline fallback on the deployed HTTPS origin.
