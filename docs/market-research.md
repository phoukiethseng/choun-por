# Market research — Khmer wishing / congratulatory poster builders

**Research date:** 31 December 2026
**Subject:** Choun Por — Khmer Wishing Studio (this repository)
**Method:** Public web review of competing tools, app-store listings, template platforms and adjacent Khmer design products. Findings are based on publicly visible pages at the time of research; features and prices may change and were not verified by sign-up or purchase.

> **Note:** This is the round 1 report. Its baseline assumptions (localStorage, 5 × 5 fonts, English-only UI, no PDF) have since been superseded by the current working tree. See [`market-research-round2.md`](market-research-round2.md) for the updated competitive landscape and prioritised competitiveness ideas.

---

## 1. Executive summary

**Yes — similar products already exist.** This is not an empty category.

- The **closest direct competitor** is **BayonStore — Khmer Wishing Letter Studio** (`bayonstore.com/utilities/wishing-letter`). It is a free browser tool that generates Khmer wishing letters and congratulatory posters with occasion presets, eight colour themes, background patterns, kbach/gold frames, a photo-frame step, custom wish text and 1080 × 1440 HD image export. It is listed as one of BayonStore's 15+ free utilities.
- **Kong Rotana's Khmer Frame Name Maker / Khmer Frame Name Studio** is a published Android and Windows app for Khmer kbach frames, name art, guest plaques and name cards. It is adjacent (name/frame art and print sheets) rather than a portrait-based wishing-poster composer.
- **Ley Prompt Studio** offers a Khmer Greeting Letter tool inside an AI photo/creative suite, and **Khmer AI** advertises AI-generated Khmer posters and social posts.
- **Generic platforms** (Canva, Template.net, Seapik, PosterMyWall, Adobe Express, etc.) carry Khmer New Year and congratulations templates, but they are not built around Khmer ceremonial composition or kbach systems.
- **Khmer digital-invitation platforms** (Kh Invite, K-Invitation, Mangkol, iInvited, MONEO, SAAMBOT, San Printing Ring) are an adjacent, more commercially developed category. They compete for the same "Khmer ceremony design made easy" budget, but focus on shareable invitations, RSVP and KHQR gifting rather than print-ready wishing posters.

**The gap Choun Por can own:** no product found combines all of the following in one tool:

1. composable template axes (layout × theme × pattern × border) instead of fixed templates;
2. deep per-role Khmer typographic control (5 display × 5 reading faces, per-role sizes, ordering, spacing, auto-fit);
3. print-grade export up to 3240 × 4860 px;
4. a multi-poster library with per-poster autosave, duplicate/rename and undo/redo;
5. fully local, no-account, no-upload operation.

So the opportunity is **depth, privacy and print quality for organisations and repeat creators**, not "first mover in Khmer wishing posters". The category exists; the premium, control-heavy niche inside it is much less served.

---

## 2. What Choun Por is, for comparison

From the project README and source:

| Area | Choun Por today |
| --- | --- |
| Form factor | Browser app (Vite + React + TypeScript), no backend, no account, no upload |
| Storage | `localStorage`; up to 24 posters; per-poster undo/redo (50 steps, session only) |
| Composition | 4 layouts × 10 themes × 10 background patterns × 4 border/kbach treatments = 1,600 combinations, plus 10 curated preset recipes |
| Typography | 5 display + 5 reading Khmer faces (25 pairings); 7 text roles with independent 60–160% size, ordering, block/line spacing; shared auto-fit; Khmer wrapping protection |
| Content | Opening line, occasion/headline, address line, honoree, title, message, sign-off; 3 Khmer sample messages; explicit line breaks |
| Imagery | Portrait upload/drag-drop, zoom/pan inside frame, portrait size 60–115%, custom logo or default lotus seal, toggle seal |
| Effects | Depth/shadow controls, text shadow, pattern strength, border choices |
| Export | PNG at 1080 × 1620, 2160 × 3240 or 3240 × 4860 px with fonts/images embedded; no PDF yet |
| UI language | English (README is English; Khmer content and typefaces supported) |
| Price | Not stated in the repository |

---

## 3. Competitive landscape

### 3.1 Direct competitor — BayonStore Khmer Wishing Letter Studio

**Source:** https://bayonstore.com/utilities/wishing-letter (page reviewed 31 Dec 2026)

Observed on the public page:

- Free, browser-based, no account wall visible before use.
- Three-step flow: **Style/Theme → Photo Frame → Wishes Text**.
- Occasions: Khmer New Year, Promotion/Appointment, Birthday, Pchum Ben, and custom wish.
- 8 luxury colour themes: Royal Khmer Gold, Imperial Navy Gold, Ruby Crimson Gold, Emerald Majesty, Traditional Lotus Bronze, Majestic Royal Purple, Ivory Silk Classic, Obsidian Gold Luxe.
- Background patterns: Sunburst, Diamond, Floral, Silk, Smooth; plus custom background image upload.
- Templates/copy for formal wish cards, commendation letters and letterhead.
- Traditional kbach borders and golden frames; photo-frame step.
- Output: 1080 × 1440 (3:4), Copy Image, Copy JPG, Download HD; tip to paste directly into Telegram/Facebook.
- Positioned as one of 15+ free utilities on BayonStore, a Cambodian digital-asset marketplace. The tool likely serves as traffic/SEO for the marketplace rather than a standalone paid product (inference).

**Why it matters:** It is the same job-to-be-done, same cultural vocabulary (kbach, gold frames, Khmer wishing formulas), same "make it in seconds" promise, and it is free. It is also already cited in this project's README as a design reference.

**Where Choun Por differs (based on public pages):**

| Capability | BayonStore Wishing Letter Studio | Choun Por |
| --- | --- | --- |
| Layout/theme/pattern/border composition | Preset themes + pattern list; fewer independent axes | 4 layouts × 10 themes × 10 patterns × 4 borders, mixable |
| Typography control | Not exposed on the public page | 5 display × 5 reading fonts, per-role size, order, spacing, auto-fit |
| Poster library | No evidence of multi-poster management | Library of up to 24 live posters, duplicate/rename/delete, per-poster undo |
| Output | 1080 × 1440 HD image | Up to 3240 × 4860 PNG |
| Privacy/offline | Browser tool; data handling not stated | No backend, no account, images never leave browser |
| Depth of ornament system | Frames/borders/patterns | Original SVG kbach crest/pedestal/wreath/corner roles + depth/shadow controls |

Caveat: the BayonStore page is client-rendered and I only reviewed publicly rendered text; it may have additional controls (fonts, sizes, other occasions) that were not visible in the initial step. Treat this as a directional comparison, not a full teardown.

### 3.2 Adjacent Khmer design tools

| Product | Platform / model | What it does | Overlap with Choun Por | Notable gaps vs Choun Por |
| --- | --- | --- | --- | --- |
| **Khmer Frame Name Maker** (Kong Rotana) | Android + Windows; free with ads; offline | Khmer kbach frames, name art, name cards, guest plaques, certificates; 20+ Khmer fonts; gradient/neon/3D text; photo in circular/organic mask; 2K/4K PNG; A4 multi-card print with cut marks; festival presets (New Year, Pchum Ben, Water Festival) | Khmer type + kbach frames + photo + export; same cultural audience | Name/frame-centric, not portrait wish-poster composition; no layout/pattern system or poster library; Google Play listing showed only "10+" downloads at review time (weak traction signal, not demand proof) |
| **Ley Prompt Studio — Khmer Greeting Letter tool** | Web; AI photo/creative suite with pricing/credits; account-oriented | Composes formal Khmer greeting letters; bundles Khmer web fonts/shaping; guides on structure and type pairing; also ID photos, restoration, prompts | Directly addresses Khmer greeting letters and Khmer shaping | Part of a broad AI photo suite, not a dedicated poster studio; no evidence of multi-poster library, kbach axis system or high-res poster export; account/credits model |
| **Khmer AI** (khmerai.net) | Web AI platform; free credits, sign-up | Chat, design of posters/social posts/logos/business cards with Khmer text; code; video | AI-generated Khmer posters and social posts | AI generation, not precise typographic/ceremonial layout control; account required; site returned HTTP 522 during this review (availability risk) |
| **Aksor: Khmer Text on Photo** | iOS; app | 25 Khmer fonts, 18 text styles, 90+ ready phrases (greetings, festivals, promotions), photo filters, save/share | Khmer festival greetings and styled Khmer text | Text-on-photo editor, not structured wishing-poster layouts; mobile-only; no kbach poster system |
| **Write Khmer Text On Photo** | Android; app | Add Khmer text to photos, greeting/invitation card templates, quotes, share | Khmer greeting cards | Photo-text editor; not a ceremonial poster builder |
| **Khmer digital-invitation platforms**: Kh Invite, K-Invitation, Mangkol, iInvited, MONEO, SAAMBOT, San Printing Ring | Web/mobile SaaS; free tiers + one-time fees or per-invitation pricing (e.g. Mangkol Pro US$19 once; iInvited free–US$99.99 per invitation) | Khmer-first wedding/event invitations, RSVP, guest links, maps, KHQR gifts, check-in | Same audience and cultural design demand; Khmer typography and ceremony templates | Different job: shareable invitations and guest management, not a downloadable congratulatory poster or a personal design studio |

### 3.3 Generic design platforms

| Platform | Relevance | Why it is not a direct substitute |
| --- | --- | --- |
| **Canva** | Huge template library, Khmer text support via Khmer fonts, congratulations poster templates, free tier | Generic workflows; no Khmer ceremonial field structure, kbach system or Khmer-specific auto-fit; users must build layouts themselves |
| **Template.net** | Many editable Khmer New Year posters, cards, flyers, messages (EPS/PSD/PNG/Word/Google Docs/online editor) | Static one-off templates; not a parametrised poster studio; limited Khmer typographic control |
| **Seapik** | AI "Khmer maker" and Cambodian templates for social posts/posters | AI template generation; not structured ceremonial composition |
| **PosterMyWall, Adobe Express, Venngage, Kapwing, Design.com, BrandCrowd, Pixazo** | Generic congratulations poster makers and templates | No Khmer-specific typography, kbach or ceremonial grammar |
| **AnyTool / XunL and similar local-first poster makers** | Browser-local poster creation, high-res PNG/PDF, privacy angle | Generic layouts, not Khmer ceremonial; validates the "local/no-upload" positioning generally |

### 3.4 The real status quo — designers and template sellers

A large share of formal Khmer congratulatory posters are still produced by:

- local graphic designers / print shops working in Photoshop or Illustrator (Behance has many Khmer wishing template and congratulatory poster portfolios);
- PSD/Canva template sellers sharing previews and selling files via Telegram/Facebook;
- organisations' own staff assembling posters from downloaded frames and images.

This is the true alternative Choun Por must beat on speed, cost, control and dignity of output — not only on features versus BayonStore.

---

## 4. Feature comparison matrix

Legend: ● strong / native · ◐ partial / limited / not evidenced · ○ not a focus · ? unknown from public page

| Capability | Choun Por | BayonStore Wishing Letter | Khmer Frame Name Maker | Ley Prompt / Khmer AI | Canva / Template.net | Khmer invitation SaaS |
| --- | --- | --- | --- | --- | --- | --- |
| Khmer ceremonial field structure | ● | ● | ◐ (name/title/role) | ● | ○ | ◐ |
| Composable layout × theme × pattern × border | ● (4×10×10×4) | ◐ (themes + patterns + frames) | ○ | ? | ○ (manual) | ○ |
| Display + reading Khmer font pairing | ● (5×5) | ? | ● (20+ fonts, single text object) | ● (Moul + reading face) | ◐ (fonts available, manual pairing) | ◐ |
| Per-role size / order / spacing control | ● | ? | ◐ (size/colour/shadow) | ? | ◐ (manual text boxes) | ○ |
| Auto-fit for Khmer | ● | ? | ? | ◐ (claims clean shaping) | ○ (manual) | ○ |
| Portrait zoom/pan + frame | ● | ● (photo-frame step) | ● | ● | ◐ (manual) | ● |
| Logo / seal | ● | ? | ◐ | ? | ◐ | ◐ |
| Multi-poster library + undo/redo | ● | ○ | ◐ (presets/history per listing) | ○ | ● (projects) | ○ |
| High-res print export | ● PNG up to 3240×4860 | ◐ 1080×1440 image | ● 2K/4K PNG + A4 print | ? | ● PNG/PDF | ○ (screen-first) |
| PDF / bleed / CMYK | ○ (not yet) | ○ | ◐ (A4 print layouts) | ? | ◐ (PDF Print) | ○ |
| No account, local-only, private | ● | ? | ● offline | ○ account/credits | ○ account/cloud | ○ account |
| Mobile app / mobile-first | ◐ responsive web | ◐ responsive web | ● Android + Windows | ◐ web | ● apps + web | ● mobile web |
| AI generation | ○ | ○ | ○ | ● | ◐ | ◐ |
| Sharing / RSVP / gifts | ○ | ◐ copy image to chat | ○ | ○ | ◐ share link | ● |
| Khmer UI | ○ (English UI) | ● Khmer-first UI | ◐ bilingual store listing | ◐ bilingual guides | ◐ English-first | ● |
| Price | not stated | free | free + ads | credits / free tier | freemium | free tier + one-time fees |

---

## 5. Market signals

1. **Free is the default for single-poster tools.** BayonStore's Wishing Letter Studio is free; Kong Rotana's apps are ad-supported/free; generic template platforms have free tiers; Khmer invitation platforms offer free plans. A standalone paid single-poster generator will struggle on price alone.
2. **Money is being charged in the adjacent invitation category.** Mangkol charges US$19 once for Pro; iInvited ranges from free to US$99.99 per invitation; K-Invitation and MONEO charge per invitation with KHQR. This shows Cambodian customers will pay for ceremony-related digital outcomes when the value is clear (sharing, RSVP, gifts, no reprint).
3. **AI is entering the category.** Khmer AI, Ley Prompt Studio and generic AI poster makers are pushing "describe it and get a Khmer poster". Choun Por's counter-position is control, correctness and print quality, not speed of generation.
4. **Mobile and Khmer-language UI matter.** The most visible Khmer-specific products are mobile apps or Khmer-first websites. Choun Por is currently a desktop-leaning English web app.
5. **Distribution beats features in this niche.** BayonStore already ranks/gets found through a tool directory; Kong Rotana distributes through Google Play and Microsoft Store; invitation platforms grow through Facebook/Telegram sharing. Choun Por has no stated distribution channel yet.

---

## 6. Positioning assessment

**Defensible strengths**

- Deepest compositional control found in the category: independent layout/theme/pattern/border axes, 25 font pairings, per-role typography, ordering, spacing and shared auto-fit.
- Print-grade output (3× 3240 × 4860) versus 1080 × 1440 from the direct competitor.
- Local-only privacy story (no account, no upload, no backend) — credible for government, school, pagoda and company communications with sensitive portraits.
- Library/repeat workflow for organisations producing many posters (up to 24 posters, duplicate, rename, per-poster history).
- Original SVG kbach ornament system and well-documented ceremonial grammar.

**Weaknesses / threats**

- Category already has a free, Khmer-first direct competitor with a shorter flow (3 steps) and "seconds" promise.
- Choun Por's English-only UI, desktop-oriented editing and no PDF/bleed may lose non-designers and print buyers.
- No AI, no cloud sync/share, no mobile app, no payment/business model visible.
- `localStorage` (~5 MB) limits high-resolution portraits; competitors on cloud or native apps do not have this ceiling.
- Generic platforms and AI tools can copy 80% of the visual result for free, even if with less control.
- The project README itself cites BayonStore and Kong Rotana as references — the team should treat them as competitors to benchmark, not just inspiration.

**Best-fit segments (hypothesis to validate)**

1. **Organisations and institutions** (ministries, schools, pagodas, banks, associations) that issue formal congratulatory posters with portraits, titles and seals and need print-quality, repeatable output.
2. **Print shops and freelance designers** who want a fast, high-resolution Khmer composition tool and reusable client libraries.
3. **Privacy-sensitive users** who cannot upload portraits to cloud/AI tools.

**Less favourable segments:** casual users posting a quick Khmer New Year greeting to Facebook/Telegram — BayonStore, Aksor, Canva and AI tools already satisfy this for free with less effort.

---

## 7. Recommendations

1. **Do not position as "the first Khmer wishing poster maker".** Position as the **professional/print-grade Khmer wishing studio** — "complete control, print-ready, private". Lead with print resolution, typography depth, composable styles and no-upload privacy.
2. **Validate the organisation segment first.** Interview 10–15 potential users (school administrators, pagoda committees, bank/ministry communications staff, print shops). Test whether they currently pay designers, how often they produce posters, what output sizes/PDF they need, and whether privacy is a real purchase driver.
3. **Close table-stakes gaps before launch:**
   - Khmer-language UI (at least a language toggle);
   - PDF export with A4/print sizes and optional bleed;
   - mobile-friendly editing flow (or PWA/offline install);
   - lighter storage path (IndexedDB or file-based project save/export/import) to escape the 5 MB `localStorage` ceiling;
   - more occasions/sample messages (Pchum Ben, Water Festival, birthday, retirement, graduation, promotion, anniversary).
4. **Add one or two "wow" differentiators competitors cannot match quickly:**
   - organisation brand kits (saved logos, seals, default fonts, reusable poster presets);
   - batch/CSV personalisation (one template → many honorees) for schools and associations;
   - project export/import files for sharing between staff;
   - background removal or portrait enhancement done locally (if it stays on-device).
5. **Monetisation hypothesis:** keep a free tier for single posters; charge a one-time or low annual licence for organisation features (unlimited posters, brand kits, batch, PDF/print pack, no attribution). Avoid per-poster micro-payments unless distribution proves it. Benchmark against Mangkol's US$19 one-time and the free direct tools.
6. **Distribution plan:**
   - Khmer and English landing pages targeting terms such as "សារលិខិតជូនពរ", "ផ្ទាំងជូនពរ", "Khmer wishing poster", "Khmer congratulation poster maker", "ក្បាច់ខ្មែរ frame";
   - demo videos on Facebook/Telegram Khmer design and business communities;
   - partnerships with print shops and Khmer invitation platforms (cross-sell rather than compete);
   - publish template previews and the ceremonial grammar guide as content marketing.
7. **Keep a competitor watchlist:** BayonStore Wishing Letter Studio (features, whether it adds fonts/layouts/library or accounts), Kong Rotana apps (store growth, print features), Ley Prompt Studio and Khmer AI (AI quality and pricing), Khmer invitation platforms (whether they add poster export).

---

## 8. Limitations

- Review is based on public pages on 31 December 2026; I did not create accounts, pay for plans or run full product teardowns.
- BayonStore's Wishing Letter Studio page is interactive/client-rendered; some controls may exist beyond what the initial page exposed.
- No traffic, revenue, download or user-satisfaction data was available. The Google Play "10+" downloads figure for Khmer Frame Name Maker is a listing snapshot, not a market-size estimate.
- No primary interviews or survey were conducted as part of this desk research.

---

## 9. Sources reviewed

- BayonStore — Khmer Wishing Letter Studio: https://bayonstore.com/utilities/wishing-letter
- BayonStore — free utilities index: https://bayonstore.com/utilities
- Kong Rotana — Khmer Frame Name Maker: https://kongrotanaofficial.github.io/page/khmer-frame-name-maker.html
- Google Play — Khmer Frame Name Maker: https://play.google.com/store/apps/details?id=com.kongrotana.khmerframenamemaker
- Microsoft Store — Khmer Frame Name Studio: https://apps.microsoft.com/detail/9mzmtr1mpplh
- Ley Prompt Studio — Khmer greeting letter guide: https://www.leypromptstudio.com/guides/khmer-greeting-letter-design-guide
- Ley Prompt Studio — about: https://www.leypromptstudio.com/about
- Khmer AI — about: https://khmerai.net/en/about (search-indexed content; direct fetch returned HTTP 522 on 31 Dec 2026)
- Aksor: Khmer Text on Photo (iOS): https://apps.apple.com/us/app/aksor-khmer-text-on-photo/id6835125750
- Write Khmer Text On Photo (Android): https://play.google.com/store/apps/details?id=khm.text.khmeronphoto
- Canva — congratulations poster templates: https://www.canva.com/posters/templates/congratulations
- Template.net — Khmer New Year templates: https://www.template.net/khmer-new-year
- Seapik — Khmer AI design templates: https://seapik.com/ai-design/khmer-maker
- Kh Invite: https://www.khinvite.com/khmer-wedding-invitation
- K-Invitation: https://k-invitation.com/?hl=en
- Mangkol: https://mungkul.com/ and https://www.mangkol.com/about
- iInvited: https://iinvited.io/
- MONEO: https://moneoez.com/
- SAAMBOT: https://www.saambot.com/?lang=en
- San Printing Ring: https://sanprintring.space/
- Generic poster makers reviewed via search: PosterMyWall, Adobe Express, Venngage, Kapwing, Design.com, BrandCrowd, Pixazo, AnyTool, XunL
- Project README and `src/data/presets.ts` in this repository (for Choun Por's current capabilities)
