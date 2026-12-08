# Vencord iOS Account Switcher Implementation Plan

> **For agentic workers:** Implement task by task in this session. Steps use checkbox syntax for tracking.

**Goal:** Make account switching easy to tap through on iOS, preserve saved accounts, support Discord's own 2FA sign-in flow, and name built IPAs Vencord.

**Architecture:** Keep the existing More Alts account schema and Discord session switch API, but replace token/password handling UI with a safe native sign-in/save-current-account path. Update the IPA workflow to pass the existing `build-ipa.py --name` option on every IPA build and rename the artifact.

**Tech Stack:** Vendetta plugin JavaScript, React Native components, Python IPA builder, GitHub Actions YAML.

**Spec:** `docs/superpowers/specs/2026-12-08-mobile-account-switcher-design.md`

## Global Constraints

- “The native sign-in path must allow Discord's normal two-factor challenge (authenticator/security key or other method Discord offers). Do not collect the 2FA code in the plugin.”
- “Preserve existing locally saved accounts and order when upgrading.”
- “Set the IPA's displayed app name to ‘Vencord’ whether or not a custom bundle ID is supplied.”
- “Preserve internal Distra identifiers and the default bundle ID.”
- Do not install dependencies or execute project build/test scripts from the untrusted source archive.
- Do not add or run tests; use source inspection and syntax/config parsing only.

## Review Focus

- **Current account selected:** the row is visibly current and cannot accidentally switch to itself; keep state derived from Discord's current user.
- **Missing or stale saved account:** skip malformed entries safely and keep account order stable.
- **2FA during add:** no password/token prompt exists; if native navigation is unavailable, explain that the user must sign in through Discord then save the current account.
- **Sensitive data:** no plugin UI or log copies, exports, imports, raw passwords, or 2FA codes.
- **IPA naming:** `--name Vencord` is passed with and without an optional bundle ID; default bundle identity stays unchanged.

---

### Task 1: Mobile account list and safe account actions

**Files:**
- Modify: `builtin-plugins/sources/ApexTeamPL__Apex-Plugins/plugins/MoreAlts/Settings.js`
- Modify: `builtin-plugins/sources/ApexTeamPL__Apex-Plugins/plugins/MoreAlts/AccountActions.js`
- Modify: `builtin-plugins/sources/ApexTeamPL__Apex-Plugins/plugins/MoreAlts/index.js`
- Modify: `builtin-plugins/sources/ApexTeamPL__Apex-Plugins/plugins/MoreAlts/Logger.js` only if any sensitive field is logged by the retained flow.

**Interfaces:**
- Consumes: `storage.accounts`, `storage.accountOrder`, `UserStore.getCurrentUser()`, and Discord's `switchAccountToken` module.
- Produces: a touch-friendly account list where a row tap switches accounts, a current-account marker, and an add-current-account action that preserves the existing storage schema.

- [ ] Remove email/password and raw-token add flows, token-copy/import/export/password setup, force-logout shortcuts, and token-returning commands from this plugin. Do not delete account records while doing so.
- [ ] Make the whole non-current account row the switch action; show a clear current marker; keep remove in a separate confirmation menu/action.
- [ ] Keep Add account safe: invoke a stable Discord native account-add/sign-in entry if discoverable; otherwise show the Discord sign-in instruction and a “Save current account” action. Never request credentials in the plugin.
- [ ] Ensure 2FA challenges stay inside Discord UI and that plugin logs include neither secrets nor account emails.
- [ ] Read back the edited source and inspect all remaining `token`, `password`, `clipboard`, and auth endpoint references in this plugin.

### Task 2: Vencord display name and IPA workflow

**Files:**
- Modify: `.github/workflows/build.yml`
- Modify: `README.md`
- Modify: user-visible product title/version labels in `src/ui/settings/sections.ts`, `src/ui/pages/General.tsx`, and `src/plugins/core/distrahelper/shared.ts` / `debug.ts` as needed.
- Modify: `scripts/build-ipa.py` only if its CLI docs still describe the output as Distra after the workflow change.

**Interfaces:**
- Consumes: existing `build-ipa.py --name` and optional `--bundle-id` CLI flags.
- Produces: IPA artifact named `Vencord.ipa`, whose installed app display name is Vencord with either the default or supplied bundle ID.

- [ ] Pass `--name Vencord` on every IPA build, independently of `bundle_id`; retain the optional `--bundle-id` branch as-is.
- [ ] Rename the IPA output and uploaded artifact to Vencord.
- [ ] Update the app-facing name and README introduction to clearly label this as an unofficial community iOS modification; keep internal compatibility keys such as `DISTRA_*`, routes, package IDs, and default bundle ID unchanged.

### Task 3: Static review and source handoff

**Files:**
- Review changes in all Task 1 and Task 2 files.
- Create: `outputs/Vencord-iOS-source.zip` from the final project tree, excluding temporary `.taste-skill` material.

**Interfaces:**
- Consumes: completed source changes.
- Produces: a source archive in the requested outputs directory and a concise report of limitations.

- [ ] Review the final diff manually for preserved account order, token exposure, and unchanged bundle identity.
- [ ] Parse the changed YAML and check changed JavaScript syntax without executing the project or installing dependencies.
- [ ] Package the project source for handoff; do not claim a Defender clean result or a signed IPA build.
