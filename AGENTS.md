# Architecture rules

- Keep care-profile switching in shared presentation-only state at both Passport entry points; never mutate identity, stored health details or grants when switching. Helper capability switches are disabled previews, not permission controls, so UI-only work cannot silently grant access.

- Keep Saved Memories in its own Overview-area subtab at both Passport entry points, using the shared reader and subnavigation; this prevents Profile from omitting access. Keep search, pinned filtering and pagination over the existing browser-local store. Manual additions create notes only and open the saved note after clearing list filters. Chat message saves use a shared editable preview and never retain a full transcript; the local consent/account state gates new memories and recall, while existing memories remain removable when saving is off.

- Keep care-saving consent in one event-driven, browser-local prototype dialog triggered after shared account completion or explicit save actions, never route loads; keep optional uses in Privacy settings so declining does not block care.

- Keep the original editorial self-check layout, score, short guidance, gauge and crisis help public; use inline Read more actions through the shared AuthModal prototype registration/sign-in flow, require that same account step before sharing a result, and mount full answer/AI readers only after completion to preserve other screens and consistent account steps.

- Keep the Mermaid dependency's DOMPurify override at a patched release (at least 3.4.17) until upstream guarantees it; this prevents vulnerable transitive sanitizer versions from returning.

- Intake settings separate form sections and standard measures into tabs with collapsible section groups, preserving the existing shared local intake store and preview/editor flows.

- Chat-originated prescription requests use their separate local-only store; manual session prescriptions remain independent to avoid mixing workflows.
- Derive doctor attention counts from the shared chat-request response state through useChatRxQueue; subscribe to same-tab and cross-tab changes so all notification placements stay consistent.
- Use the shared ChatRxCount for doctor attention badges; this indicates pending work, never clinical triage or emergency status.
- Large demo queues use search, review-state filtering and pagination rather than expanding every request at once.
- Provider-booked follow-up designs share a separate local-only appointment store across provider and client views; recurring series expand into individually payable visits with shared series metadata, while email previews and manual calendar exports cannot send messages, charge money, or imply live synchronization.
- The provider demo calendar derives follow-up events directly from the shared follow-up store, so new recurring visits and client payment status updates cannot diverge between views.
- Calendar preview samples are seeded once into the shared local follow-up store, preserving existing bookings and skipping overlapping slots so sample events remain consistent across views.
- The follow-up booking calendar checks shared weekly hours and local follow-up overlaps for the full visit duration and each recurring date; it does not imply external-calendar availability. Visit-length options are chosen from what the provider's available hours allow at the selected time, not as a free dropdown.
- Provider demo data lives in src/lib/providers.ts: `practice` includes Doctor and Psychiatrist, and doctors carry a `specialty` that drives Find support's specialization filter and card pill. Why: one data shape keeps categories, search, and cards consistent, and new demo providers stay fictional and local-only.