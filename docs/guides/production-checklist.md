# Production Checklist

Use this checklist before shipping an app built from this starter to real users.

## 1. App identity

- [ ] Replace the app name.
- [ ] Replace the app slug.
- [ ] Replace icons and splash screen assets.
- [ ] Configure deep-link scheme.
- [ ] Confirm bundle identifiers for iOS and Android.

## 2. Environment values

- [ ] Create production Supabase project.
- [ ] Create production PowerSync instance.
- [ ] Store production secrets in CI or hosting secret storage.
- [ ] Keep `SUPABASE_SERVICE_ROLE_KEY` out of the mobile app.
- [ ] Confirm `.env` is not committed.

## 3. Supabase security

- [ ] Enable Row Level Security on user data tables.
- [ ] Test that User A cannot read User B data.
- [ ] Review storage bucket privacy.
- [ ] Review edge function secrets.
- [ ] Rotate any test keys before launch.

## 4. PowerSync

- [ ] Verify sync rules match client schema.
- [ ] Test offline create/edit/delete.
- [ ] Test reconnect behavior.
- [ ] Test a fresh install with existing server data.
- [ ] Test conflict behavior for the most important tables.

## 5. Authentication

- [ ] Configure production redirect URLs.
- [ ] Test sign up, sign in, sign out, and password reset.
- [ ] Test expired sessions.
- [ ] Test auth behavior after app restart.

## 6. Notifications

- [ ] Configure APNS for iOS.
- [ ] Configure FCM for Android.
- [ ] Test push permission prompts.
- [ ] Test notification preferences.
- [ ] Test quiet hours or digest behavior if enabled.

## 7. Localization and accessibility

- [ ] Run `npm run i18n:check`.
- [ ] Check Arabic RTL layout.
- [ ] Check large text sizes.
- [ ] Check screen reader labels for core flows.
- [ ] Avoid hardcoded user-facing text.

## 8. Quality gates

```bash
npm run lint
npm run typecheck
npm test
npm run verify:docs
npm run i18n:check
```

Also run relevant `.agents/skills` audits for your changed areas.

## 9. Store release

- [ ] Configure EAS project.
- [ ] Build internal test releases first.
- [ ] Test on at least one real iOS device.
- [ ] Test on at least one real Android device.
- [ ] Prepare privacy policy.
- [ ] Prepare screenshots.
- [ ] Prepare store description.

## 10. After launch

- [ ] Monitor crashes and errors.
- [ ] Watch Supabase and PowerSync usage.
- [ ] Review feedback from early users.
- [ ] Patch critical issues quickly.
- [ ] Keep release notes updated.
