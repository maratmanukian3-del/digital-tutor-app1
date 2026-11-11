<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep student payment controls and financial summaries on the dedicated `/finances` route so student records stay focused on teaching details.
- Keep pricing copy in one localized catalog shared by the landing and pricing routes to prevent conflicting feature promises.
- Keep the landing auth overlay mounted until dashboard navigation commits; key the app shell by resolved location to avoid replaying the previous page.
- Store confirmed lesson amounts by local date; derive earned income and charts from these records so unmarked days never become revenue and later price edits do not rewrite earnings.
- Keep SubscriptionProvider outside TutorDataProvider; share activeStudents across financial consumers to apply the same tariff scope everywhere.
- Sum financial amounts in integer cents and keep scheduled projections separate from confirmed income to avoid rounding errors and double-counting payments as earnings.
- Generate calendar month and weekday labels with Intl and a supported-locale fallback so every selectable language renders safely.
- Keep home-screen installation manifest-only, with icons and root head links; add no offline service worker unless offline support is explicitly requested to keep previews uncached.
- Account data uses owner-scoped Cloud caches and ordered writes; await profile persistence before completing onboarding so reloads cannot discard it.
- Load the development refresh preamble before the auth context; its browser-only initialization prevents preview route chunks from failing without affecting production rendering.
- Remember successful account access on this device for returning-entry presentation only; never treat that marker as authentication or bypass Cloud password verification.
