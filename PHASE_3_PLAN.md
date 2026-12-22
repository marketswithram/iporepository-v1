# Phase 3 proposal · Admin history and year filters

The goal is to make every past IPO and member settlement easy to find while keeping current work visible. This is a proposal. No Phase 3 changes have been applied.

## Shared period selector

- Default to the current Indian financial year, April 1 through March 31. Also offer calendar years with records and All Time. Use IST for timestamps.
- Keep one admin selection across navigation and refresh in the same tab. Clear it on sign-out. Keep the member selection separate.
- Keep search, month, status, and segment filters local to each page. Reset pagination and month when the year changes. Show the date used beside each selector.
- Filter and calculate totals in the database before pagination. Return 20 rows per page. Reuse existing settlement records and keep stored amounts unchanged.

## Delivery order

| Step | Page                | Proposed behavior                                                                                                                                                                                         |
| ---- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Admin Reports       | Replace the first 100 completed IPOs with searchable, paginated results. Filter by listing year, month, and All / Mainboard / SME. Keep per-IPO details and the existing CSV export.                      |
| 2    | Admin User Details  | Remove the 100-application limit. Match member History by application date. Match member Profit & Loss by listing date with the same fallback rule as Phase 2. Keep profile and approval details visible. |
| 3    | Admin Dashboard     | Filter completed IPOs and group profit by period. Keep total users, active IPOs, and pending work visible across every period. Link the completed count to the matching report list.                      |
| 4    | Admin IPOs          | Keep draft, open, closed, and processing IPOs accessible regardless of the selected year. Apply the listing year filter to completed IPOs. Keep existing name, code, and status searches.                 |
| 5    | Listing Performance | Filter historical entries by listing date and segment. Keep IPOs awaiting figures discoverable, including those without a listing date. Preserve the Day 3 GMP % field and existing edit behavior.        |

## Historical reporting rules

- Use the listing date for admin IPO history. Put missing listing dates in a separate **Date missing** view and include them in All Time. Show a count with a link to the schedule editor. Do not silently assign these IPOs to the year they were created.
- Count a completed IPO with no applicants as completed. Show **No one applied** for confirmed cases. Exclude it from settlement averages. Distinguish it from a missing settlement for an IPO with participants.
- For period summaries show completed IPO count, settled IPO count, gross profit or loss, charges, tax reserve, and distributable profit. Use the published settlement figures once per IPO. Flag unavailable historical figures and identify how many IPOs contributed to each total.
- Keep published settlements read-only in Reports. Leave comparisons between years and new export formats for a later phase.

## Release checks

1. Verify that a non-admin cannot read another member's data through an admin report. Keep the Phase 2 member function restricted to the signed-in member.
2. Seed more than 100 completed IPOs and more than 100 applications for one member. Find the oldest records by search and pagination. Confirm that totals remain unchanged when switching pages.
3. Test a March 31 application with an April 2 listing. The application belongs to the earlier year in History and to the later year in Profit & Loss. Compare the admin and member views for both years.
4. Reconcile a shared gain, an investor-only loss, tax, and refunds with the saved settlement and existing CSV. Verify that an IPO with multiple accounts contributes only once to group totals.
5. Check empty periods, pending results, no applicants, missing dates, and changes to listing dates. Verify active work remains accessible from a prior year.
6. Check that the admin selection survives navigation and refresh, clears on sign-out, and stays independent of the member selector. Recheck the public archive and Phase 2 member reports.

## Decisions before implementation

1. Should undated completed IPOs stay in **Date missing**, or use the completion date as a labeled fallback?
2. Should the dashboard lead with **Distributable profit** after charges and tax reserve, or **Gross profit**? The recommendation is distributable profit, with both figures available in Reports.
