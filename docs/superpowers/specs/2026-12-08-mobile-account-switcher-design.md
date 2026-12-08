# Vencord iOS account switching — design

## Intent

Give the existing iOS account manager a desktop-like account list that is quick to use with a thumb, and make the built IPA display the requested name, **Vencord**. Identify the build in project documentation as an unofficial community iOS modification.

## Approaches

- **Chosen — native-feeling account list:** keep the existing account records and switch API, but make the full account row the switch action, clearly mark the current account, and put add/remove management in the same screen. Use Discord's own sign-in/account UI to add a session.
- **Desktop-style settings table:** add search, tabs, and more per-account controls. Rejected because this one-screen mobile list has no useful account states to filter, and the extra controls would slow the main action.
- **Use only Discord's native switcher:** avoids a second account list, but cannot provide the requested one-screen management until the app exposes a stable native view API.

## Goals and boundaries

- Open the switcher from the existing Account Switcher entry in Discord settings; keep the list and switch action in one view.
- Show each saved account's avatar and name, with an unmistakable “Current” state. Tapping anywhere on another account's row switches to it; use at least 48px touch targets and keep row actions separate.
- Put “Add account” at the bottom of the list. Use Discord's native sign-in/account flow and then save the signed-in account. If the native flow cannot be opened reliably, offer “Save current account” after the user signs in through Discord; do not fall back to a plugin password or token form.
- The native sign-in path must allow Discord's normal two-factor challenge (authenticator/security key or other method Discord offers). Do not collect the 2FA code in the plugin. Switching uses the saved session; if Discord requires reauthentication, complete the challenge in Discord's own UI.
- Preserve existing locally saved accounts and order when upgrading. Keep using the app's existing switching mechanism for those sessions.
- Remove this plugin's token display/copy/import/export and direct email/password login paths. Do not write tokens, passwords, or email addresses to plugin logs.
- Set the IPA's displayed app name to “Vencord” whether or not a custom bundle ID is supplied. Preserve internal Distra identifiers and the default bundle ID so existing installs are not silently turned into a different app.

## Screen direction

Use the **True-black flat** app direction (seed **2133296546**) with the host Discord dark palette and typography. Its desktop no-sidebar/table pattern is redrawn as a single native iOS list because the plugin is embedded in Discord and the job is account selection, not table filtering. Keep the screen compact: title and current-account context first, then the account rows, with a bottom “Add account” action that does not cover the last row. Use restrained separators and neutral surfaces; do not add a web-style dashboard shell.

## Constraints and remaining implementation choices

- Relevant source: `builtin-plugins/sources/ApexTeamPL__Apex-Plugins/plugins/MoreAlts/`, its pinned patch in `builtin-plugins/patches/ApexTeamPL__Apex-Plugins.patch`, and `.github/workflows/build.yml` plus the build README.
- Account switching still needs the existing local session records; this change does not migrate or encrypt the current plugin storage. Do not expose those records through clipboard, export, debug logs, or password fields.
- Use existing Discord and React Native components and dependencies. Do not change the project framework, icons, or unrelated plugins.
- The exact native add-account navigation entry point is not documented in this source bundle. Inspect the runtime modules during implementation; if no stable entry exists, use the “Save current account” fallback above and leave adding/login to Discord's own UI.
- The current plugin's custom credential login explicitly reports that MFA/2FA accounts are unsupported; removing that path is required for 2FA support rather than an optional cleanup.
- The supplied archive has no Discord IPA, signing credentials, or Apple build environment, so this source change cannot itself produce a signed installable IPA here.

## Malware scan finding

The archive was inspected as data and extracted with path checks. No executable payloads were found in the archive. Static review of `More Alts!` found token and password handling sent only to Discord API endpoints in the inspected code, with no evidence there of third-party token exfiltration. Microsoft Defender's command-line scan failed in this environment, so the archive cannot be certified virus-free from this review.
