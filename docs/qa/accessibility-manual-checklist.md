<h1 id="manual-keyboard-and-contrast-checklist"><img src="../assets/section-headings/manual-keyboard-and-contrast-checklist.svg" alt="Manual keyboard and contrast checklist: keyboard operation, visible focus, and measured contrast" width="100%"></h1>

[← Back to test plan](test-plan.md)

Use this checklist for `A11Y-02` and `A11Y-03` on a current local build of the personal project. Automated axe checks exclude `color-contrast`; passing them is not evidence that text or controls meet contrast requirements. Record the date, browser/version, viewport, build revision, tester, and evidence location with the test run.

> [!IMPORTANT]
> Automated accessibility scans do not establish keyboard or contrast conformance. Record manual observations and measured contrast pairs separately.

<h2 id="keyboard-and-visible-focus"><img src="../assets/section-headings/keyboard-and-visible-focus.svg" alt="Keyboard and visible focus: navigation order and focus indicators" width="100%"></h2>

- [ ] Start signed out at `/login`. Use only Tab, Shift+Tab, Enter, and Space to reach and operate email, password, sign-in, and error recovery. Confirm focus order follows the visual task order and each focused control has a visible indicator.
- [ ] Sign in and navigate the project list, dashboard, and issue list without a pointer. Confirm project links, issue links, pagination, search, status/priority/label filters, sorting, saved-filter selection, saving, deletion, and label creation are reachable and operable.
- [ ] Open an issue detail page. Reach the status selector, editable fields, label checkboxes, comment form, and navigation links by keyboard. Confirm labels announce their purpose and checked state; verify there is no keyboard trap.
- [ ] Trigger a validation or save error. Confirm focus remains usable, the error is announced, and keyboard navigation can continue or correct the form.
- [ ] Repeat at 200% browser zoom and a narrow viewport. Confirm controls remain visible, focus is not clipped, and no workflow requires dragging or precise pointer movement.

<h2 id="text-and-non-text-contrast"><img src="../assets/section-headings/text-and-non-text-contrast.svg" alt="Text and non-text contrast: measurements for text, controls, and colors" width="100%"></h2>

- [ ] Use a contrast-measurement tool on rendered foreground/background color pairs; do not judge contrast from color swatches or screenshots alone.
- [ ] Record the actual foreground and background colors and measured ratio for normal body text, small labels, links, status/priority badges, error and success messages, and text over panels.
- [ ] Check interactive boundaries and indicators (buttons, inputs, selected controls, focus indicators, and status meaning conveyed by graphics) in default, hover, focus, selected, and disabled states where present.
- [ ] Compare results with WCAG 2.2 AA criteria: at least 4.5:1 for normal text, 3:1 for large text, and 3:1 for applicable non-text UI components and graphical objects. Record exceptions and the exact criterion rather than treating an unmeasured state as passing.
- [ ] Attach the measurement report or screenshots and list any failures, untested states, and remediation follow-up. Do not report contrast conformance unless the relevant states were measured and reviewed.

<h2 id="evidence-record"><img src="../assets/section-headings/evidence-record.svg" alt="Evidence record: build, browser, measurements, and follow-up" width="100%"></h2>

| Field | Result |
|---|---|
| Test case | `A11Y-03` |
| Date / tester | |
| Browser / version / viewport / zoom | |
| Build revision | |
| Keyboard workflow result and defects | |
| Contrast tool / measured pairs / ratios | |
| Untested states and limitations | |
| Evidence location / follow-up | |
