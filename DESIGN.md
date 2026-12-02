# IP Atlas / Anthropic article reference

Design read: a research article and presentation for mixed audiences, styled after the specific Anthropic article the user supplied: https://www.anthropic.com/claude-fable-and-mythos-5-2.

DESIGN_VARIANCE: 5. MOTION_INTENSITY: 3. VISUAL_DENSITY: 4.

Reference inspected in a real browser at 1440px. Observed: near-black cover, centered regular-weight serif headline, luminous curved horizon, numbered dotted-leader index; then a #faf9f5 article with approximately 625px reading measure, serif text, restrained figures and a left reading-position navigation rail. No Anthropic branding or proprietary fonts are copied.

Implementation: original datagram route takes the place of the reference horizon artwork. Existing calculations and source content are preserved. The case datagram moves from the cover into a figure in the article. Light paper is the initial reading theme; manual dark mode is retained under a separate editorial theme preference. One intentional dark-cover-to-paper transition follows the explicit reference. The masthead becomes the article surface after the cover leaves view.

Source Serif 4 (OFL) is self-hosted with Vietnamese glyph coverage for headlines, prose and presentation text. Existing self-hosted Manrope handles controls, navigation and labels; monospace handles exact bytes and calculations. Warm neutral figures and subdued copper replace green lab styling. Navigation pills and 4px technical figures are separate documented shape roles.

The established reading anchors, 15 visual slides, N-toggle speaker notes, bibliography and protocol labs retain their behavior. A visible focus state, reduced motion, light/dark contrast, mobile menu and side navigation remain part of verification. The cover arc shows the same A/R1/R2/R3/B example and motivated TTL labels. On mobile, the central router labels remain inside the viewport.

Primary layout rules live in dist/style.css; reference-specific editorial styling lives in dist/editorial.css. No framework or component library added.

## Review-driven teaching improvements

Preserve mode, audited against the existing cover and slide screenshots before editing. Dials remain DESIGN_VARIANCE 5 / MOTION_INTENSITY 3 / VISUAL_DENSITY 4. The serif, paper, black cover, horizon arc, wordmark, pill navigation and figure radius system remain. `dist/teaching.css` extends these tokens for functional figures and presentation sizing; it does not introduce another brand theme.

Muted colors on the five IPv4 field groups are semantic encodings with text labels, rather than additional brand accents. Fragment payloads use neutral/copper variations with explicit F1/F2/F3 labels. Packet movements show state changes; autoplay is opt-in and pauses on visibility change. Reduced motion removes spatial transitions without hiding simulation steps.

Main slide claims and diagrams fit the target 1280×720 and 1920×1080 viewports. Lab dialogs may scroll independently to expose detailed controls. The dialog moves the existing article lab node and restores it, retaining focus, slide index and reveal step. No raster illustrations or decorative image generation are needed for exact protocol diagrams.
