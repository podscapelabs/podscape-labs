# PodScape interaction contract

The six categories below define the **primary role of a control**, not six new portals. A portal may contain widgets and a shortcut may open an inline workflow. Never duplicate an underlying data operation just to expose it in another place.

| Area | Portal | Shortcuts | Widgets | Dropdowns / small controls | Inline workflows / dialogs | Dedicated pages |
| --- | --- | --- | --- | --- | --- | --- |
| Home | Personal workspace | Global navigation choices, including Manager care actions | Collection totals, schedule, recent colony, progress, favorites, discovery, spotlight, recent updates, guide highlight, arcade entries, vendor highlight, market news | Widget selection and ordering, shortcut replacement | Dashboard/shortcut editor, onboarding | Search, account, linked content |
| Index | Catalogue and collection | Discover, Collection, Wishlist, organisms, photo and request actions, guides | Individual profile care, moisture, traits, taxonomy, behavior, habitat, diet, breeding, related guides, sources, collection and photos | Organism, genus, care level, sort, collection status | Species request and photo contribution dialogs; collection/wishlist status changes | Species profiles, full guide, colony records |
| Manager | Colony maintenance | Quick Care, Multi-care, Population, Notes, Schedule, History, Add Bin, Colonies, Scan, QR, Bulk QR, Import, Archived, Saved Species | Care attention, recent bins, totals, recent care, insights | Misting interval, breeding status, bin selection, search | Add bin, care, bulk care, population, notes, schedule, recent history, colony directory | Detailed bin, full history, scanner, labels, import, archived/saved views |
| Fun Zone | Arcade | Game launches, categories, saved games, rankings, exchange, PodBound | Featured games, categories, saved games, rankings, progress, market watchlist, pinned games | Category and game filters, favorite toggles | Temporary categories/favorites panel when widget hidden, dashboard editor | Individual games, rankings, market trading, account progress |
| Shop | Customizable product discovery workspace | Products, categories, featured, vendors, recent, search, vendor application | Featured Products, Shop Categories, Recently Updated Products, Availability Overview, Vendor Discovery | Search/category/availability filters | Widget library and dashboard arrangement | Full catalogue views, product details, vendor directory/application |
| Field Guide | Husbandry library | Topics, all guides, Index, Manager | Featured and recent guide content | Topic/search filters | No separate routine workflow | Full guides |
| PodBound | Card-game project | Game info, card gallery, merchandise, Index, related destinations | Original artwork and project content | Card catalogue filters | Existing catalogue interactions | Card catalogue and connected content |
| Owner Studio | Private administration | Desk and operations destinations | Desk directory, QA controls | Workstream filters and QA disclosures | Existing preview/test controls | Full owner desks, security and analytics |
| Shared utilities | Menu / Account / Community | Destinations, pins, settings | Account progress and relevant content where available | Theme, preferences, status and filters | Feedback, personalization, onboarding | Account settings, community resources, published updates |

## Maintenance rules
- Default Manager puts due care ahead of recent bins and totals. Custom layouts remain valid. Add Widget is the sole dashboard widget-library entry point; all Manager tools remain in Customize.
- Generic care requires choosing a bin; row-launched care names the bin before writing.
- Use one Manager workflow for shortcut, due-widget and recent-bin care.
- Multi-care confirms every multi-bin write, shows hidden selected bins, and can replace selection with current matches.
- Preserve saved shortcut IDs, while hiding redundant choices from new selections. Six equal tiles, one row.
- Widget data must originate in recorded values or published content; no fabricated counts or false empty states.
- Use existing server authorization and care actions; schedule remains local-device planning, not a health assessment.
- Keep full detail pages reachable without forcing navigation for routine work.

## Verification
Run `npm run test:portal-refinement` and `npm run test:maintenance-contract`, then the production build. Source checks do not replace authenticated mobile/desktop browser tests or five-theme review. This is a source-level inventory of the audited entry points, not proof every secondary route has been exercised.

- Default portal headers show the six shortcut tiles directly below search, without a Shortcuts/Customize heading or divider. Press-and-hold, context menu and keyboard F2 (or focus-only Edit shortcuts) open the existing editor. Done, replacement, reorder and reset remain available in edit mode.
