# Market research round 2 — 2026 competitive landscape and competitiveness ideas

**Research date:** 31 December 2026  
**Subject:** Choun Por — Khmer Wishing Studio (current working tree)  
**Supersedes for current capabilities:** `docs/market-research.md` (round 1, same date; several of its baseline assumptions are now out of date)  
**Method:** Public web review of direct competitors, adjacent Khmer design tools, generic AI greeting/poster tools, print-readiness guidance and Cambodia's 2027 holiday calendar. Tevoda's public app script and public configuration endpoint were also inspected to verify feature and pricing claims. No accounts were created, no payments were made and no competitor exports were purchased. Findings are directional, not a full product teardown.

---

## 1. Executive summary

Round 1 concluded that Choun Por could own **depth, privacy and print quality** for formal Khmer wishing posters. Round 2 finds that the bar has moved in three important ways:

1. **A much stronger direct competitor has appeared: Tevoda Khmer Poster Maker.** It is free for single posters with no sign-up, runs in the browser with photos staying on-device, and combines occasion templates, 13+ Khmer frames, custom brand colours, a 6-second video export, batch personalisation up to 200 names with optional photos, a greeting-letter mode with Khmer lunar date and A4 PDF, holiday reminders, Telegram login and a paid Pro/brand-kit tier. It sits inside a 16-tool hospitality funnel, not as a standalone toy.
2. **Local-only/no-upload is now table stakes, not a moat.** Tevoda, RatFrame, 123 Toolbox and others explicitly say processing happens in the browser; BayonStore's tool is also browser-based. Choun Por should keep privacy as a trust promise, but cannot lead with it alone.
3. **The market is splitting into three tiers.** Free, broad, mobile-first tools for casual/venue use (Tevoda, BayonStore, Hora Khmer, iKhmer Chat); general Khmer design studios with strong export/font controls (RatFrame); and AI-assisted visual generation (Picsart Flow, Promli, Homiwork, Canva AI). Choun Por still has the deepest **ceremonial typography and compositional control** in the category, and its PDF with bleed/crop marks is still more print-specific than anything evidenced from competitors. But it is a **craft studio without an organisation workflow or a distribution engine**.

**Bottom line:** Choun Por's defensible position is not "another Khmer poster maker". It is the **print-grade Khmer ceremony studio for organisations and print professionals** — the tool a school, pagoda committee, bank, ministry, association or print shop uses when the poster must be typographically correct, on-brand, consistent across many honourees and genuinely printable.

The biggest competitiveness gaps are now:

| Gap | Why it matters now |
| --- | --- |
| Occasion breadth and time-to-first-poster | Choun Por has 3 sample messages; Tevoda has 18 templates and Hora has 9 occasion categories. Depth is hidden behind a blank-canvas workflow. |
| Batch personalisation | Tevoda supports up to 200 names, optional per-person photos and a ZIP; Khmer certificate tools already batch names. Schools and associations need this. |
| Brand kits and reusable styles | Tevoda sells a brand kit (logo, name, phone, address, colours, frame) as Pro; Choun Por's logo is per-poster only. |
| Social formats and short video | Tevoda exports 4:5 and 9:16 plus a 6-second video; iKhmer Chat outputs 1:1, 4:5 and 9:16 in one click. Choun Por only exports 2:3. |
| Formal letters/certificates | Tevoda has a photo-page + formal-letter mode with lunar date, signature, stamp and A4 PDF. Khmer certificate generators are emerging. |
| Print-shop readiness beyond bleed | Current Choun Por PDF is a 300 DPI JPEG image in RGB, not vector text or CMYK. Print shops often ask for CMYK/PDF-X and vector text. This is still an open gap Choun Por can own. |
| Distribution | Tevoda has 16 tools, Telegram and a hospitality SaaS; Hora has an astrology audience; BayonStore and RatFrame have utility suites; iKhmer has a chat/shop ecosystem. Choun Por has no visible acquisition channel. |

**Five moves that would most improve competitiveness:**

1. **Occasion-first Quick Start + curated recipe gallery** — 10–15 occasion packs with ready Khmer copy, date fields and recommended styles, while keeping the advanced editor.
2. **Brand kits + batch personalisation** — reusable organisation identities and CSV/list → many posters/certificates with auto-fit Khmer names, optional photos, ZIP and multi-page print PDF.
3. **Aspect-ratio-aware social formats** — 4:5, 1:1 and 9:16 layouts (not crops) and lighter JPEG/WebP exports; then a 6–8 second video export.
4. **Own "print shop ready"** — validate real print-shop requirements, then add CMYK conversion, vector/outlined text where feasible, multi-page PDF and a print spec sheet. Pair this with a formal letter/certificate mode.
5. **Build distribution into the product** — free occasion landing pages, live template gallery, shareable/print-shop handoff packs, a Telegram reminder bot and print-shop/partner integrations.

Do **not** chase generic text-to-image AI. Research on Khmer visual text generation shows diffusion models still fail on Khmer script, and competitors themselves market "true Khmer text, not images of letters". Choun Por should use AI only where deterministic text stays untouched: background/ornament generation, local portrait cutout, and optional wish drafting or proofing.

---

## 2. Choun Por baseline — what changed since round 1

The working tree has closed most of round 1's table-stakes gaps:

| Area | Round 1 report said | Current working tree |
| --- | --- | --- |
| Storage | `localStorage`, ~5 MB ceiling | IndexedDB (`chounpor-wishing-studio`), `localStorage` fallback, automatic migration; still max 24 posters |
| UI language | English-only | Khmer / English toggle, remembered per device |
| Typefaces | 5 display × 5 reading | 12 display × 7 reading (84 pairings), optical size corrections, modular type scale |
| Export | PNG only, up to 3240 × 4860 | PNG 1080 × 1620 / 2160 × 3240 / 3240 × 4860 **and** 300 DPI PDF: A4, A5, A3, US Letter, 10 × 15 cm, 20 × 30 cm; 0/3/5 mm bleed; crop marks; TrimBox/BleedBox |
| Offline / mobile | Not addressed | Installable PWA, offline app shell, mobile Preview/Edit pane switch, safe-area padding |
| Backup | Not present | JSON project export/import with images, validation, merge and 24-poster limit handling |
| Type & layout control | 5 × 5 fonts, per-role size/order/spacing | Same axes, now with modular type scale, per-role leading, per-face optical correction, explicit line breaks |
| Editor | English, desktop-leaning | Khmer/English, three tabs, live thumbnails, duplicate/rename/delete, per-poster undo/redo |

**Still absent in the current code (verified by source search):**

- No batch/CSV personalisation.
- No short-video or animated export.
- No 4:5, 1:1 or 9:16 social artboards — only 2:3.
- No reusable brand kit or organisation style library.
- No formal letter, certificate or award mode.
- No background removal or portrait cleanup.
- No custom font import.
- No CMYK or vector-text PDF; PDF pages are placed as JPEG images at 300 DPI (`src/lib/exportPdf.ts`).
- Only 3 ready messages (New Year, Appointment, Wedding); 10 curated style presets.
- 24-poster workspace cap.
- No public template/occasion landing pages or acquisition funnel in the repository.

**Current strengths to protect:** 4 layouts × 10 themes × 10 patterns × 4 borders (1,600 combinations), 12 × 7 typefaces, per-role typography and ordering, Khmer wrapping/auto-fit, 300 DPI PDF with bleed/crop marks, local-first IndexedDB/PWA, backup/import and per-poster undo. No competitor reviewed matches that combination of ceremonial structure, typographic depth and print setup.

---

## 3. Competitive landscape

### 3.1 Tevoda — Khmer Poster Maker (primary direct benchmark)

**Sources:** `https://tevodaos.com/tools/poster-maker/`, `https://tools.tevodaos.com/poster/`, public app script `app.js?v=18`, public config `https://tools.tevodaos.com/api/public.php` (reviewed 31 Dec 2026).

Observed on the public page/app:

- **Positioning:** "Free Khmer Poster Maker: birthday, New Year and wedding" — one of 16 free web tools for restaurants, bars, cafés and hotels. Khmer and English, phone/tablet/computer, Telegram login for account features.
- **Price/free tier:** Single posters are free with no sign-up. Batch and video use credits. Public config on review date listed **Pro at US$5.00/month**, and credit packs **50 posters / US$2**, **200 / US$6**, **1,000 / US$20**, with `max_batch: 200`. The same config reported `payments_ready: false` and `sandbox: true`, so treat these as published prices, not proof of live billing.
- **Templates/occasions (18 template IDs in the app script):** Happy New Year 2027, New Year countdown, Birthday, Wishes, Khmer New Year, Pchum Ben, Wedding, Greeting letter, Wedding anniversary, Condolence, General greeting, plus venue templates: Happy hour, Ladies night, Live music/DJ, New menu, Grand opening, Sports night, Holiday hours.
- **Frames (13 shown in the app text):** Naga, Naga plain, Naga + flowers, Kbach, Lotus, Gold line, Prasat, Kbach vine, Hol silk, Pagoda roof, Festive, Modern round, Flower on photo.
- **Themes:** 10 presets plus custom colours; custom background/accent.
- **Typography:** Canvas-drawn with **Moul** for titles and **Battambang** for body text; the public page does not expose the kind of display/reading pairing, per-role sizing or optical corrections Choun Por has.
- **Content fields:** recipient name, sender name, headline, dedication, occasion, ready wish, highlighted words, wish ending, opening line, closing; optional logo, business name, phone/Telegram, address, logo position, brand colours.
- **Photo:** upload, drag to move, zoom slider/Ctrl-scroll; local processing ("Your photo never leaves your device").
- **Formats:** Feed 4:5, Story 9:16, square, "High Print", photo, A4 PDF, and **6-second animated video** (free first videos; videos use credits). Batch supports up to 200 names, optional photos in the same order, and ZIP download; 1 credit per poster, 2 per video, up to 30 videos per batch.
- **Brand kit (Pro):** save logo, name, phone/Telegram, address, colours, frame and logo placement; unlimited promotion posters.
- **Greeting letter (សារលិខិតជូនពរ):** photo page in a gold frame plus a formal letter page with logo, national motto, **Khmer lunar date calculated automatically**, signature and stamp; export as picture or A4 PDF.
- **Wishes mode:** New Year, Christmas, Khmer New Year, Pchum Ben, opening, anniversary, thank-you; logo, sender, optional team photo, Khmer digits and brand colours; square, story, A4 PDF or 6-second video.
- **Retention/distribution:** Telegram login, "Remind me on Telegram" before New Year, Khmer New Year, Pchum Ben and other big days; part of Tevoda OS's 16-tool funnel and hospitality SaaS.

**Assessment:** Tevoda is now the product Choun Por must benchmark against for workflow breadth. Its weaknesses versus Choun Por are likely typography depth, ceremonial hierarchy control, design-axis composability, and print-shop specifics (bleed/crop marks/CMYK/vector text are not advertised). Its strengths are speed, mobile-first flow, batch, brand, video, formal letters, occasion breadth, pricing clarity and distribution. **It can plausibly satisfy 80% of an organisation's request before Choun Por is even discovered.**

### 3.2 Hora Khmer — Greeting Card (កាតជូនពរ)

**Source:** `https://horakhmer.com/greeting-card` (reviewed 31 Dec 2026).

- Khmer-first greeting-card maker inside **Hora Khmer**, a Khmer astrology/calendar site with a large content surface (daily calendar, yearly horoscope, auspicious days, name dictionary, etc.).
- Flow: choose a frame, add a photo, write wishes, download **PNG or PDF**.
- Nine occasion filters: Khmer New Year, Pchum Ben, Water Festival, International New Year, Birthday, Wedding, Graduation, Visak Bochea, General wishes.
- Page shows a large gallery of frame cards for Pchum Ben and other occasions; donation-supported (KHQR/ABA), no account wall visible for the card tool.
- No evidence of display/reading font pairing, per-role typography, batch, video, brand kit or bleed/crop-mark print specs.

**Assessment:** Less of a feature threat than Tevoda, but a **distribution threat**: Hora already owns a Khmer-first audience and can cross-sell greeting cards from its astrology tools. Its frame gallery also makes occasion browsing feel immediate. Choun Por's advantage remains design control and print quality; its disadvantage is being unknown.

### 3.3 BayonStore — Khmer Wishing Letter Studio (updated)

**Sources:** `https://bayonstore.com/utilities/wishing-letter`, `https://bayonstore.com/utilities`, `https://bayonstore.com/about` (reviewed 31 Dec 2026).

- Free, browser-based, Khmer-first, no account wall visible; one of 15+ free utilities on a Cambodian digital-asset marketplace (also offers an AI Background Remover).
- Three steps: **Style & Theme → Photo & Frame → Wishes & Text**.
- Five occasions: Khmer New Year, Promotion/Appointment, Birthday, Pchum Ben, Custom Wish.
- 8 luxury colour themes; 5 background patterns (Sunburst, Diamond, Floral, Silk, Smooth) **plus custom background image upload**.
- Traditional kbach borders/golden frames; photo-frame step.
- **New/expanded since round 1:** templates for formal wish cards, congratulatory letters and letterheads.
- Output: 1080 × 1440 (3:4); Copy Image, Copy JPG, Download HD; tip to paste directly into Telegram/Facebook.
- No evidence of multi-poster library, font pairing, batch, video, bleed/crop marks or CMYK.

**Assessment:** Still shallower than Choun Por on typography and print, but BayonStore has added the two things casual users notice: custom backgrounds and formal letter/letterhead templates. It remains a free traffic magnet for its marketplace.

### 3.4 RatFrame — Design Studio (general Khmer/English design studio)

**Source:** `https://ratframe.com/design-studio/` (reviewed 31 Dec 2026).

- Free, runs in the browser, Khmer and English, no account needed; optional account only for saving to cloud.
- 24 templates: food promotion, restaurant menu, product advertisement, Facebook sale post, YouTube thumbnail, social post, product launch, business card, etc. Not ceremony-specific today.
- **31 open-source fonts plus custom font file import**; long Khmer lines wrap at word breaks.
- Photos: crop, brightness/colour, shadows, outlines, rounded corners; multi-page documents with reorder/duplicate.
- **Export:** PNG, JPEG or WebP at 96/150/300 DPI; multi-page PDF; SVG; all pages as ZIP. A4 at 300 DPI = 2481 × 3509 px.
- IndexedDB local save; `.rfdesign` backup file; mobile gestures (tap, drag, pinch zoom); panels slide in on phones.
- PDF pages are pictures so Khmer always looks right; text is not selectable; SVG keeps real text. Tested Chrome/Edge/Firefox, not Safari.
- Part of a broader Frame & Tools suite (PDF editor, video editor, mockup, background removal).

**Assessment:** RatFrame is not a ceremonial wishing-poster specialist, but it sets the **expected baseline for export, font import, project backup and mobile editing** — and it could add ceremony templates faster than Choun Por can add batch/video. Its image-based PDF is comparable to Choun Por's current raster PDF; its 300 DPI raster/SVG/ZIP breadth is broader.

### 3.5 iKhmer Chat — Poster feature (Khmer-first chat/shop ecosystem)

**Sources:** `https://ikhmerchat.com/features/poster`, `https://ikhmerchat.com/faq`, `https://ikhmerchat.com/about` (reviewed 31 Dec 2026).

- Khmer-first chat, calling and selling app built by Ai Brain Tech Co., Ltd. (Phnom Penh); Android, iPhone, Windows, Mac and web.
- "Create Poster" turns a product photo plus a few words into posters in **three sizes: 1:1, 4:5 and 9:16** from one click.
- 24 modes in 10 categories (general, clothing, phone, food/drinks, cars/motorbikes, cosmetics, furniture, electronics, festivals); colours derived from the product photo and changeable.
- Real Khmer text, not generated letter images; product photo is framed, not redrawn.
- Store poster library; monthly poster quotas by shop package; KHQR payments directly to seller bank accounts; Facebook Page/Messenger integration.
- AI video feature separately makes 30-second to 3-minute Khmer-voice videos.

**Assessment:** Different job (commerce posters rather than ceremonial wishing), but it is a strong signal for **mobile-first, multi-size export and ecosystem distribution**. It is also a potential future partner/cross-sell channel rather than only a competitor.

### 3.6 Khmer batch certificate and formal-document tools

- **123 Toolbox — Certificate Generator** (`https://123tool.app/certificate-generator`): "Batch-generate decorated certificates with correctly shaped Khmer names — one page per recipient"; processed on-device; Khmer/English; free.
- **ToolKH — Certificate Generator Pro** (`https://toolkh.rean.me/tools/certificate-generator-pro`): 10 Khmer/English certificate presets (Khmer Academic Gold, Royal Heritage, RUPP diploma, philanthropy, workshop, sports, etc.), many Khmer fonts (Kantumruy Pro, Moul, Siemreap, Battambang, Nokora) and Latin fonts, A4/Letter/A3/Square, PNG/JPEG/PDF, **bulk PDF export from a name list**, local preview. Sample data is AI-generated for demonstration.
- **CertLeaf** (`https://certleaf.com/en-kh`) and others: bulk CSV certificates with QR verification, localized KHR pricing.

**Assessment:** Batch formal documents for Khmer audiences are already being productised. Choun Por's poster language, kbach ornament and print PDF could produce a more beautiful, ceremony-grade certificate/letter, but only if batch and formal-document modes are added.

### 3.7 Generic AI greeting/poster tools

- **Picsart Flow** (`https://picsart.com/km/design/greeting-cards/`): Khmer-language page for AI greeting cards from photos; "one style for all cards", edit names/dates, Nano Banana Pro/GPT Image 2/Nano Banana 2 models; credit-based; Pro/Ultra plans.
- **Promli** (`https://promli.com/km/app/pictures/create/greeting-card`) and **Homiwork** (`https://homiwork.com/km/app/pictures/create/greeting-card`): Khmer-language AI greeting-card generators from prompts/photos, free credits, credit packs.
- **Canva AI Poster Generator**, **Template.net** (Khmer New Year templates, AI poster generator), **Seapik**, **Adobe Express**, **PosterMyWall**: broad templates and AI generation; not built around Khmer ceremonial grammar or kbach systems.
- **Tevoda, iKhmer Chat and RatFrame all explicitly position "real/true Khmer text"** against AI-generated letter images.

**Why AI is not a direct substitute for the core job:** A 2025 ICDAR workshop study on Khmer visual text generation found SD3.5 Large, Flux.1 dev and DeepFloyd IF consistently failed to generate Khmer text, often producing Chinese/English-like glyphs; only sketch/specialised approaches produced some Khmer, with long-text and positioning limits. A 2026 pilot on Khmer document VQA similarly reported serious native-script errors and 0.0% direct-model accuracy on Khmer-script answers in its subset. The practical conclusion for Choun Por is not "ignore AI" — it is **separate visual generation from text**: generate backgrounds/ornaments or assist with copy, but render Khmer with real fonts, shaping and human-reviewable text.

### 3.8 Feature comparison matrix

Legend: ● strong/native · ◐ partial/limited/not evidenced in detail · ○ not a focus/absent · ? unknown from public pages.

| Capability | Choun Por (current) | Tevoda Poster | Hora Khmer Card | BayonStore Wishing Letter | RatFrame Design Studio | iKhmer Chat Poster |
| --- | --- | --- | --- | --- | --- | --- |
| Core job | Formal Khmer wish posters | Greeting posters, venue promos, letters | Greeting cards inside astrology site | Wishing letters/posters | General Khmer/English design studio | Shop product posters |
| Occasion/template breadth | 3 samples, 10 style presets | 18 templates, 13 frames, 10 themes + custom | 9 occasion filters, large frame gallery | 5 occasions, 8 themes, 5 patterns + custom bg | 24 general templates | 24 product modes in 10 categories |
| Design-axis control | ● 4 layouts × 10 themes × 10 patterns × 4 borders | ◐ theme/frame/colour, fewer type controls | ◐ frame + photo + text | ◐ theme/pattern/frame | ◐ freeform editor | ◐ mode/auto colour |
| Khmer typography depth | ● 12 × 7 faces, modular scale, per-role size/order/spacing, optical correction | ◐ Moul + Battambang | ? | ? | ● 31 fonts + custom import | ◐ real Khmer text, limited font control |
| Formal ceremony grammar | ● opening/address/honoree/title/message/sign-off/seal | ● ready templates + letter mode | ◐ card text | ● wish fields + letter/letterhead templates | ○ general text | ○ product fields |
| Portrait control | ● upload, zoom/pan, size, drag on poster | ● upload, drag, zoom, position | ● photo upload | ● photo-frame step | ● crop/brightness/effects | ● product photo, auto colour |
| Brand kit | ◐ per-poster logo only | ● Pro: logo, name, phone, address, colours, frame, position | ◐ venue logo | ◐ custom background/logo? | ◐ account save | ● shop identity/auto colours |
| Batch personalisation | ○ | ● up to 200 names, optional photos, ZIP | ○ | ○ | ○ | ○ (library, not batch) |
| Social aspect ratios | ○ 2:3 only | ● 4:5, 9:16, square | ? | ◐ 3:4 only | ● custom sizes | ● 1:1, 4:5, 9:16 |
| Short video | ○ | ● 6-second animated video | ○ | ○ | ○ | ◐ separate AI video feature |
| PNG export | ● 1080/2160/3240 × 1620/3240/4860 | ● High Print | ● PNG | ● 1080 × 1440 | ● 96/150/300 DPI | ● 3 sizes |
| Other raster/vector export | ○ JPEG/WebP/SVG/ZIP | ○ (video, PDF) | ○ | ◐ Copy JPG | ● JPEG/WebP/SVG/ZIP | ○ |
| Print PDF | ● 300 DPI, A4/A5/A3/Letter/10×15/20×30, bleed 0/3/5 mm, crop marks, TrimBox/BleedBox | ◐ A4 PDF; bleed/CMYK not evidenced | ◐ PNG/PDF; specs not evidenced | ○ | ● multi-page PDF, 300 DPI A4; image-based, no bleed/CMYK evidenced | ○ |
| CMYK / vector text / PDF-X | ○ raster RGB PDF | ? not evidenced | ? | ○ | ○ image PDF; SVG has text | ○ |
| Local/no-upload | ● IndexedDB, PWA, offline | ● photos local; account for batch/Pro | ● browser | ● browser | ● IndexedDB; optional account | ○ app/cloud |
| Khmer UI | ● Khmer/English toggle | ● Khmer-first + English | ● Khmer-first | ● Khmer-first | ● Khmer/English | ● Khmer-first |
| Mobile experience | ◐ responsive PWA, Preview/Edit toggle | ● phone-first flow | ● mobile web | ◐ web | ● touch gestures, slide-in panels | ● native apps + web |
| Distribution/funnel | ○ standalone | ● 16 tools, Telegram, hospitality SaaS | ● astrology/calendar audience | ● marketplace + 15+ utilities | ● PDF/video/mockup suite | ● chat/shop ecosystem |
| Price observed | Not stated | Free single; Pro US$5/mo; credits 50/$2, 200/$6, 1,000/$20 (config, sandbox) | Free/donation | Free | Free | Quotas by shop plan |

---

## 4. Market signals

1. **Free is the floor; workflow is the upsell.** Tevoda gives away single posters and charges for batch/video/brand. BayonStore, Hora and RatFrame are free. A standalone paid single-poster generator will struggle; organisations will pay for saved identity, batch, print-ready output and time saved.
2. **Price anchors are low.** Tevoda publishes US$5/month for Pro and US$2–20 for credit packs; Mangkol was observed at US$19 one-time in round 1; iInvited ranged free–US$99.99 per invitation. A local-first one-time or low annual organisation licence is more defensible than metered per-poster credits.
3. **Distribution is bundled.** Every strong Khmer competitor is attached to something else that brings traffic: a 16-tool hospitality suite, an astrology site, a digital marketplace, a PDF/video tool suite, or a chat/shop app. Choun Por is a standalone destination with no visible funnel. This is now as important as any missing feature.
4. **Privacy/local is expected.** Multiple competitors state on-device/browser processing. Choun Por should keep it and make it verifiable (offline badge, no-network export test), but the lead message must be outcome: typography, print quality, speed for repeat work.
5. **Batch, brand and multi-format are the new table stakes for organisations.** Tevoda has all three; iKhmer has multi-size and shop identity; Khmer certificate tools have batch. Choun Por has none of batch/brand-kit/multi-format.
6. **Video is becoming a distribution format.** Tevoda exports 6-second video; Picsart/Canva/Promli push AI video and animated posts. A static 2:3 poster is no longer the whole social deliverable for Facebook Reels, TikTok or Telegram stories.
7. **Print-shop readiness is still under-served.** None of the reviewed competitors advertises bleed + crop marks + CMYK + vector/outlined text + PDF/X together. Choun Por already has bleed/crop marks/TrimBox. Print guidance from PDF24, VistaPrint, OlingoPrint and GoldenPrint consistently names 300 DPI, 3 mm/0.125 in bleed, CMYK and embedded/outlined fonts as what print shops ask for; many digital printers accept RGB and convert, so Choun Por should validate with actual Cambodian print shops before investing in CMYK/PDF-X.
8. **Khmer cultural accuracy is a moat against sloppy AI.** Real Khmer shaping, lunar dates, ceremonial address formulas and occasion-specific copy require deliberate, reviewable systems. Competitors are already using "true Khmer text" as a selling point; Choun Por can go further with proofing/QA and expert-reviewed occasion packs.
9. **The 2027 calendar creates concentrated demand windows.** Cambodia's 2027 public holiday schedule includes Khmer New Year on 14–16 April, Pchum Ben on 29 September–1 October and Water Festival on 12–14 November (secondary lists total roughly 22 public-holiday days). Tevoda already offers Telegram reminders before these dates. Occasion packs timed to the calendar are both a product feature and a marketing calendar.

---

## 5. Where Choun Por wins, is at parity, and loses

### Wins (protect and market)

- **Ceremonial compositional depth:** four layouts, ten themes, ten patterns, four border treatments, 1,600 combinations, per-role typography, ordering, spacing, modular type scale and optical size correction. No competitor reviewed exposes anything comparable.
- **Khmer typeface breadth with curation:** 12 display × 7 reading faces versus Tevoda's Moul + Battambang, iKhmer's limited set and BayonStore's unexposed set. RatFrame has 31 fonts but not ceremonial pairing/hierarchy.
- **Print setup:** 300 DPI PDF, six page sizes, 3/5 mm bleed, crop marks, TrimBox/BleedBox. Competitors have PDFs but no evidenced bleed/crop/TrimBox workflow.
- **Local-first workspace:** IndexedDB, PWA offline, backup/import, per-poster undo, 24 live posters. Still strong for privacy-sensitive portraits and offline use.

### At parity

- Khmer/English UI (RatFrame, Tevoda).
- Photo upload + zoom/pan (Tevoda, BayonStore, RatFrame).
- No-account browser use (BayonStore, Hora, RatFrame, Tevoda single).
- High-resolution PNG (RatFrame 300 DPI, Tevoda "High Print").
- Project backup (RatFrame `.rfdesign`, Choun Por JSON).
- Khmer-first presentation (Tevoda, Hora, BayonStore, iKhmer).

### Losses (close or deliberately avoid)

- **Time-to-first-poster:** blank canvas + 3 samples versus occasion-first flows and 18–24 templates.
- **Batch and repeat work:** no CSV/list batch, no per-recipient photos, no ZIP/multi-page batch PDF.
- **Brand kit:** per-poster logo versus saved organisation identity and default styles.
- **Social formats and video:** 2:3 only, no video.
- **Formal letters/certificates:** no letter/certificate mode.
- **Portrait cleanup:** no background removal/retouch.
- **Export breadth:** no JPEG/WebP/SVG/ZIP; PDF raster RGB only.
- **Mobile simplicity:** responsive PWA is good, but Tevoda/iKhmer are phone-first with one-minute flows and native apps.
- **Distribution:** standalone tool versus bundled funnels with Telegram, SEO and partnerships.
- **Price clarity:** no stated price/tier; competitors are free or clearly priced.

---

## 6. Recommended competitiveness ideas

Priorities reflect **impact on competitiveness × feasibility** for the current React/Vite codebase. "Effort" is a rough engineering/design estimate, not a commitment.

### Priority summary

| # | Idea | Priority | Impact | Effort | Primary competitor signal |
| --- | --- | --- | --- | --- | --- |
| 1 | Occasion-first Quick Start + curated recipe gallery | P0 | High | S–M | Tevoda 18 templates, Hora 9 occasions, BayonStore 5 occasions |
| 2 | Brand kits + reusable organisation styles | P0 | High | S–M | Tevoda Pro brand kit; iKhmer shop identity |
| 3 | Social artboards (4:5, 1:1, 9:16) + JPEG/WebP | P0 | High | M | Tevoda 4:5/9:16; iKhmer 1:1/4:5/9:16; RatFrame export breadth |
| 4 | Batch personalisation (names + optional photos → ZIP / multi-page PDF) | P0 | Very high | M–L | Tevoda batch up to 200; Khmer certificate batch tools |
| 5 | Print-shop-ready "Print Pack" (validate, then CMYK/vector/multi-page/spec sheet) | P1 | Very high (positioning) | M–L | No competitor owns full print specs; print guidance asks CMYK/PDF-X |
| 6 | Formal letter / certificate / award mode | P1 | High | M | Tevoda greeting letter; Khmer certificate generators |
| 7 | 6–8 second animated video export (9:16 / 4:5) | P1 | High (reach) | M–L | Tevoda 6-second video; Picsart/Canva AI video |
| 8 | Local portrait cleanup + background removal | P1 | Medium–High | M | BayonStore/RatFrame background removal |
| 9 | "Khmer Proof" typography/copy QA + optional AI assist that never touches glyphs | P1–P2 | Medium–High (differentiation) | M | AI's Khmer text weakness; competitors market "true Khmer text" |
| 10 | Distribution engine: free tools, occasion landing pages, gallery, reminders, partnerships | P0–P1 (parallel) | Very high | S–M ongoing | Tevoda/Hora/BayonStore/RatFrame/iKhmer all bundled |
| 11 | Handoff pack: print PDF + social PNGs + project JSON + font/credit sheet in one ZIP | P2 | Medium | S | RatFrame ZIP/SVG; print-shop handoff need |
| 12 | Custom font import with shaping/licensing checks | P2 | Medium | M | RatFrame 31 fonts + import |

---

### P0 — next release: close the workflow gaps

#### 1. Occasion-first Quick Start + curated recipe gallery

**Problem:** Choun Por's depth is only visible after a user understands the four axes and seven text roles. Tevoda/Hora/BayonStore let users start from "what is the occasion?".

**Idea:** Add a **Quick Start** entry point (not a replacement for the editor):

- Ask occasion → relationship/formality → style mood → upload photo (optional) → pre-filled poster opens in the existing editor.
- Ship **10–15 occasion packs** with expert-reviewed Khmer copy, suggested layout/theme/pattern/border/font pairing, and date placeholders:
  - Khmer New Year, International New Year, Pchum Ben, Water Festival, Visak Bochea, King's Birthday / national days, Women's Day
  - Birthday, wedding, wedding anniversary, graduation, promotion/appointment, retirement, housewarming/opening, thank-you/appreciation, condolence (sensitive, reviewed copy)
- Keep the existing "load sample" chips, but make them occasion-aware and searchable.
- Add a **recipe gallery** of 24–30 complete starting points (occasion × 2–3 looks) with real live thumbnails; "apply full recipe" vs "apply style only".
- Surface a "Start from a sample" strip in the editor and library, and link occasion landing pages to pre-seeded editor states.

**Why it wins:** Improves time-to-value for non-designers without dumbing down the advanced editor; makes the 1,600-combination depth discoverable; gives SEO pages a natural landing target.

**Acceptance:** A first-time user can produce a credible poster in under 3 minutes without opening Style controls; each occasion pack passes native-Khmer review; Quick Start state is fully editable and undoable.

#### 2. Brand kits + reusable organisation styles

**Problem:** Organisations repeat the same logo, seal, fonts, colours, sign-off and footer. Choun Por stores these per poster only.

**Idea:** A local **Brand Kits** library:

- Save: logo/seal image, organisation name, default sign-off/footer, display/reading fonts, theme/palette, border/pattern preferences, optional address/phone/social line, default seal on/off.
- Apply a kit to the current poster or set it as the default for new posters; "apply identity only" (logo/fonts/colours) vs "apply full style".
- Allow multiple kits (e.g., one per department/client) and import/export a kit separately from the full project backup.
- Show a "Brand kit applied" badge; changing kit is one undoable step.
- Pair with a higher/unlimited poster cap for Pro/Org (currently 24).

**Why it wins:** Directly answers Tevoda's Pro brand kit, but with Choun Por's stronger style axes and local privacy. Essential for print shops serving multiple clients and organisations with departments.

**Acceptance:** A user can create a kit once, then produce a new poster in the organisation's identity in two clicks; kit survives reload and is included in project backup.

#### 3. Aspect-ratio-aware social artboards + lighter export formats

**Problem:** Choun Por only exports 2:3. Feed, story and square are now standard for Facebook, Telegram, TikTok and Reels; competitors expose them.

**Idea:** Treat **artboard format** as a first-class property independent of the poster design:

- Formats: existing 2:3 print/social, 4:5 feed, 1:1 square, 9:16 story/reel (plus existing PDF page sizes).
- Reflow layout per ratio using the existing fit engine — do not simply crop, which can cut text or portraits. Let portrait/text stacks re-balance and allow per-format portrait size overrides if needed.
- Add JPEG and WebP export alongside PNG; keep PNG for lossless and PDF for print.
- Add a native **Share** action via Web Share API where supported (share image file to Telegram/Facebook/etc.).
- Remember the last-used format per poster; filename includes ratio/dimensions.

**Why it wins:** Immediately makes every Choun Por poster usable on the channels where Khmer audiences actually see it. Lighter WebP/JPEG exports are faster to send on mobile data.

**Acceptance:** Same content produces well-composed 4:5, 1:1 and 9:16 outputs with no clipped Khmer clusters or portrait cut-offs; export succeeds offline; all formats keep fonts embedded/correct.

#### 4. Batch personalisation — the organisation wedge

**Problem:** Schools, pagodas, banks and associations often need 20–200 versions of one design with different names/roles/photos. Tevoda already does up to 200 names + optional photos + ZIP. Choun Por users must duplicate and edit manually.

**Idea:** A local **Batch** mode:

- Paste names one per line or import CSV with columns: name, role/title, occasion/headline, optional photo filename, optional footer. Show column mapping and validation.
- Choose a base poster; mark which fields vary; show preview for the longest/shortest name and a sample of rows.
- Optional per-recipient photos: match by filename/row, or default to the base photo. Keep all processing local.
- Auto-fit per row (existing fit engine) and flag rows that cannot fit at readable size instead of silently shrinking to unreadable.
- Export:
  - ZIP of PNG/WebP at chosen scale (1×/2×), named `occasion-name-slug`.
  - Multi-page print PDF with bleed/crop marks, one page per recipient, for print runs.
  - Batch summary/CSV report (count, skipped rows, warnings).
- Limits: start with 100–200 rows and sequential rendering with progress/cancel; warn on memory for 3× PNG batches.
- Preserve original poster; batch runs are not destructive. Offer "save each as poster" only for small batches.

**Why it wins:** This is the clearest unmet need in the formal segment and the natural companion to brand kits and print PDF. Tevoda's batch is venue/greeting-oriented with two fonts and social output; Choun Por can offer **print-grade, typographically correct batch personalisation** that no one else evidences.

**Acceptance:** 50 real Khmer names (including long names and stacked vowels) render without shaping defects in under a few minutes on a mid-range laptop; a 10-name print PDF opens with correct page count, bleed and TrimBox; no data leaves the browser.

---

### P1 — differentiate and defend

#### 5. Print-shop-ready "Print Pack" (validate first)

**Problem/opportunity:** Choun Por's PDF is the most print-specific in the market (300 DPI, six sizes, bleed, crop marks, TrimBox), but it is a raster JPEG in RGB. Print guidance consistently lists CMYK, 300 DPI, bleed and embedded/outlined fonts as print-shop requirements. If Choun Por can say "send this PDF to your printer without conversion", that is a concrete, verifiable advantage over every competitor reviewed.

**Idea:**

- **First, validate with 5–10 Phnom Penh print shops** (and target customers): what do they actually require — RGB or CMYK, PDF/X version, outlined text, max ink, bleed, file size? Many digital printers accept RGB and convert; offset shops may require CMYK/PDF-X. Build to the validated requirement, not to generic advice.
- Add **CMYK export** as an option (ICC-based conversion; keep RGB as default for digital printers). Expose a simple "Let the print shop convert (RGB)" vs "CMYK for offset" choice, not colour-management jargon.
- Move toward **vector/outlined text** in PDF. This requires Khmer shaping + glyph outlines (e.g., HarfBuzz WASM + font outlines); treat as an R&D spike. If full vector is too heavy, offer high-resolution 300/450 DPI raster plus CMYK first, and state clearly what is vector vs raster.
- Add **multi-page PDF** (for batch, letters, certificates) and a one-page **print spec sheet** (trim, bleed, page count, colour mode, fonts, DPI, crop marks).
- Keep PNG 300 DPI as fallback for shops that prefer images.
- Add a "Print check" preview showing trim/safe/bleed zones and warnings for text/logo near trim.

**Why it wins:** Defends the "print-grade" position with something users can verify. It also makes batch print PDF credible for schools and print shops.

**Acceptance:** Pilot print shops accept the exported file without preflight rejection; PDF reports correct TrimBox/BleedBox, page size, page count and declared colour space; tests cover Khmer clusters, thin strokes, gold gradients and portrait edges.

#### 6. Formal letter / certificate / award mode

**Problem:** Tevoda already has a two-page greeting letter (photo page + formal letter page, national motto, lunar date, signature, stamp, A4 PDF). Khmer certificate tools offer batch certificates. Choun Por has no formal document mode.

**Idea:** Add a **Documents** family alongside Posters:

- **Greeting letter:** photo page + formal letter page; fields for reference number, date (solar + optional Khmer lunar), addressee, salutation, body, closing, signature image, stamp image, logo, national motto (optional, user-controlled), organisation footer. A4 with print pack.
- **Certificate / award:** landscape A4/A5; title, recipient, achievement line, date, signatory name/title/signature, seal/logo, certificate number; decorative kbach border variants; auto-fit Khmer names.
- **Appreciation / congratulation letterhead:** simpler one-page formal letter for organisations.
- Reuse the same typography system, brand kits, batch and print export; start with 3–5 expert-reviewed templates rather than a huge library.
- Be careful with official-looking elements: national motto, seals and "certificate" language should be user-supplied/optional; do not imply official issuance. Add a note that samples are illustrative.

**Why it wins:** Expands from "poster for one person" to the full formal-recognition workflow institutions already run. Tevoda validates demand for the letter format; Choun Por can out-execute on typography, print and batch.

**Acceptance:** A4 letter PDF and certificate pass print pilot; Khmer names auto-fit; batch certificates with 50 names work; no official seal/motto is pre-filled in a misleading way.

#### 7. 6–8 second animated video export

**Problem:** Tevoda offers a 6-second video free/credits; social platforms prioritise Reels/Stories/TikTok; static 2:3 posters are not enough for reach.

**Idea:** Add **Animate** export:

- 6–8 seconds, 30 fps, 9:16 and 4:5 (maybe 1:1); 1080 × 1920 or 1080 × 1350 first, 720p fallback for low-end devices.
- Motion presets: gentle portrait zoom, light sweep across gold frame, text lines reveal in hierarchy order, shimmer on ornaments, optional countdown/fireworks for New Year. Keep it tasteful and ceremonial; no meme effects.
- Render in-browser from the same poster DOM/canvas; no server upload. Use MediaRecorder/WebCodecs where available; prefer MP4/H.264 where supported, WebM fallback with a clear note. No licensed music by default; allow optional user-supplied audio later.
- Keep text as rendered by the browser (not AI-generated frames) to preserve Khmer shaping.
- Progress UI, cancel, and a warning that the tab must stay open; disable on unsupported browsers.

**Why it wins:** Extends Choun Por output into the highest-reach format and matches Tevoda's video feature. A high-craft Khmer animation with correct typography would be distinctive versus generic AI video.

**Acceptance:** 6-second 9:16 video exports on current Chrome/Edge desktop and Android Chrome with legible Khmer text throughout; no dropped frames that break shaping; file size and encode time documented; feature degrades gracefully.

#### 8. Local portrait cleanup and background removal

**Problem:** Users often have a phone photo with a busy background; formal posters look better with a clean cutout. BayonStore and RatFrame already offer background removal; Tevoda offers crop/zoom.

**Idea:**

- Add a **Portrait tools** section: one-click local background removal/cutout (lazy-loaded on-device model), edge feathering, simple background colour/blur fill, brightness/contrast/saturation, auto face-centred crop suggestion.
- Keep everything local; cache the model after first download; show progress and allow manual zoom/pan as fallback.
- Do not auto-beautify or alter facial features; no generative face changes (trust/privacy risk for official portraits).
- Offer "original" vs "cutout" toggle and preserve original image in project.

**Why it wins:** Raises perceived output quality with minimal user effort; privacy-preserving local processing is a credible differentiator for official portraits.

**Acceptance:** Typical portrait cutout completes on a mid-range device without uploading; edges look acceptable against theme backgrounds; feature is optional and does not bloat initial load.

#### 9. "Khmer Proof" QA + optional AI assist that never touches glyphs

**Problem:** AI can draft wishes or make backgrounds, but Khmer text generation is unreliable. Organisations fear embarrassing typos or broken clusters in official posters.

**Idea:**

- **Khmer Proof (deterministic, no AI required):** pre-export checks for:
  - missing glyphs / dotted-circle fallback / font coverage for the chosen text and font;
  - text overflowing or auto-fit shrinking below a readable threshold;
  - suspicious mixed Khmer–Latin spacing, repeated spaces, zero-width or control characters;
  - contrast warnings (text vs background) and text/logo too close to trim;
  - date/occasion consistency reminders (e.g., Khmer New Year year/date, lunar date field) and a final "review names and titles" checklist.
- **Wish composer (optional):** occasion/formality/length controls generate 3–5 Khmer variants from expert-written templates; user picks and edits. Start with curated templates, not a generative model, to guarantee quality. If adding an LLM, make it explicit opt-in/BYOK or on-device, and never auto-insert names/dates without review.
- **Background/ornament generator (optional, opt-in):** generate text-free decorative backgrounds or textures; overlay real text in Choun Por. If cloud AI is used, require explicit consent and keep poster text/photos out of the prompt.
- **AI layout assistant:** suggest a style recipe from occasion + photo colours (on-device colour extraction), not generate the poster image.

**Why it wins:** Turns the industry's AI weakness into a trust feature: "AI helps with ideas; Khmer text is always real, reviewable and proofed." It also reduces support issues and embarrassing export errors.

**Acceptance:** Proof catches seeded failures (missing glyph, overflow, low contrast, dotted circle) with clear fixes; no proof check changes poster content automatically; any AI feature is off by default and clearly labelled.

---

### P2 — later bets

#### 10. Distribution engine (start in parallel now)

This is not a feature inside the editor, but it is the largest competitive gap. Ideas:

- **Occasion landing pages** in Khmer and English: "Khmer New Year 2027 poster maker", "Pchum Ben wish card", "Khmer congratulation poster", "Khmer certificate maker", "Khmer greeting letter", each with a live demo pre-seeded to an occasion recipe and a clear "Open in Choun Por" CTA.
- **Public template/recipe gallery** with real thumbnails, filters by occasion/layout/theme, and "Customize this style" deep links. This turns the 1,600 combinations into browsable SEO content.
- **Free lightweight tools** that feed the studio: Khmer New Year countdown card, "find your Khmer zodiac/year" card (careful with accuracy), name-card/frame maker, or a simple "wish text generator" with expert copy. Tevoda's 16-tool funnel and Hora's astrology funnel show the model.
- **Telegram presence:** reminder bot for Khmer New Year/Pchum Ben/Water Festival with a "make a card" link; optional share-to-Telegram from the studio. Telegram is already where Khmer design assets are shared.
- **Print-shop partner programme:** offer print shops a white-labelled/co-branded studio or "Print Pack" workflow; they bring customers who need 50–500 printed posters. Cross-sell rather than compete with their design services.
- **Invitation/event platform partnerships:** Kh Invite, K-Invitation, Mangkol, iKhmer Chat etc. need poster/print outputs adjacent to digital invitations; offer a "print poster" companion.
- **Content marketing:** publish the ceremonial grammar, Khmer type pairing guide, kbach anatomy and print checklist as Khmer/English guides with editable templates. Round 1 already documented the research; turn it into public pages.
- **PWA install + share target:** let Android users share a photo/text into Choun Por; prompt install after first successful export, not on first load.

**Why it wins:** Features do not matter if the target user never finds the product. Competitors are winning on bundled distribution; Choun Por needs its own repeatable acquisition loops.

#### 11. Handoff pack

One-click ZIP containing: print PDF(s), social PNG/WebP(s), project JSON, brand-kit JSON if used, and a plain-text/PDF spec sheet (fonts, sizes, colour mode, export date, credits/licence notes). Useful for designers handing to print shops or colleagues, and for organisations archiving approved artwork. Low effort once batch/print pack exist.

#### 12. Custom font import with safeguards

RatFrame already offers 31 fonts + custom font file import. Choun Por's curated 12 × 7 set with optical corrections is arguably better for non-designers, but print shops and organisations may need a brand font. If added: validate Khmer shaping with a test string, warn about missing OpenType features/dotted circles, require the user to confirm font licence, store font locally in IndexedDB, and let the user set a manual optical scale per role since automatic optical correction is calibrated only for bundled faces. Keep this P2 until the workflow gaps are closed.

---

## 7. Positioning, pricing and segment focus

### Recommended positioning

> **Choun Por is the print-grade Khmer ceremony studio for organisations and print professionals.** Real Khmer typography, composable ceremonial design, brand consistency and print-ready output — all in the browser, with no upload required.

Supporting proof points (in order):

1. **Typography & ceremony depth** — 84 curated Khmer pairings, modular hierarchy, per-role control, ceremonial field structure.
2. **Print-ready** — 300 DPI PDF, bleed, crop marks, TrimBox; print pack with CMYK/vector/multi-page as validated.
3. **Repeatable for organisations** — brand kits, batch, reusable recipes, project backup.
4. **Private by design** — local processing, offline PWA, no account required for core use.

Do not lead with "free", "AI" or "privacy" alone; those are contested or commoditised. Lead with **"correct, beautiful and printable"**.

### Segments

| Segment | Fit | Notes |
| --- | --- | --- |
| Ministries, schools, pagodas, banks, associations, NGOs | **Primary** | Formal hierarchy, titles, seals, print runs, batch names, brand consistency. Needs procurement-friendly pricing and Khmer support. |
| Print shops and freelance designers | **Primary** | Need fast, high-res, print-spec output and reusable client kits; willing to pay for time saved; potential partners. |
| SMEs/venues sending customer wishes | Secondary | Tevoda is strong and cheap here; compete only with brand kits + batch + better craft, or partner. |
| Casual users posting a quick greeting | Avoid head-on | BayonStore/Hora/Tevoda/Canva/AI are free and faster; a free single-poster tier can still capture them as top-of-funnel. |

### Pricing hypothesis

- **Free:** full advanced editor, single-poster exports, Khmer/English, local save, 3 PNG sizes + basic PDF. Generous enough to compete with free tools and seed word of mouth.
- **Pro / Organisation licence:** brand kits, batch, multi-page print pack, video, letters/certificates, higher/unlimited posters, custom font import. Test a **one-time US$19–39** licence and a **US$3–9/month** organisation plan against Tevoda's US$5/month Pro and credit packs. A one-time licence fits local-first/offline use and school procurement better than metered credits; validate with 10–15 interviews and a pre-order test.
- **Print-shop / white-label:** annual licence or per-seat for print shops; optional co-branded landing page.
- **No per-poster micro-payments for local features** unless licensing can be enforced offline and fairly; credits conflict with the privacy/offline promise.

### Metrics to watch

- Time to first export for new users (target: under 3 minutes via Quick Start).
- Share of exports by format (2:3 PNG vs 4:5/1:1/9:16 vs PDF vs video).
- Batch adoption and posters per batch; failure/warning rate on long Khmer names.
- Brand-kit creation and reuse rate.
- Export-to-return rate within 30 days; number of occasions per returning user.
- Print Pack pilot: preflight rejection rate at partner print shops (target: zero).
- Acquisition: organic landing-page → editor open → export conversion; Telegram/partner referrals.

---

## 8. Validation plan before building the expensive items

1. **Customer interviews (10–15):** school administrators, pagoda committees, bank/ministry communications staff, association event organisers and print-shop owners. Ask: how many posters per run, who designs today, how long it takes, what formats/print specs are required, how names/photos are collected, what they pay, and whether privacy/offline matters. Use real past posters as artefacts.
2. **Print-shop spec test (5–10 shops in Phnom Penh):** send the current Choun Por PDF plus a test poster with gold gradients, thin Khmer strokes and a portrait; ask what they would reject or convert. Record required colour mode, PDF standard, vector text, bleed, max ink, file size and preferred page sizes. Build Print Pack to these answers.
3. **Batch prototype test:** run 20–50 real Khmer names (include long names, stacked vowels, mixed Khmer–Latin) through a clickable/technical prototype; measure time, fit failures, readability and whether users trust it. Compare with their current duplicate-and-edit workflow.
4. **Fake-door landing pages:** publish Khmer/English pages for "batch Khmer congratulation posters", "Khmer New Year 2027 poster maker" and "Khmer certificate maker"; measure CTA clicks and Telegram/email sign-ups before building the full features.
5. **AI benchmark:** keep a fixed test set of ~20 Khmer strings (short names, long names, stacked vowels, subscripts, mixed Khmer–Latin, numerals). Test top image models quarterly; never ship text-to-image for Khmer text unless it passes 100% with human review. Use the same set to regression-test Choun Por's own rendering and Proof feature.
6. **Price test:** present free vs US$19 one-time vs US$5/month org plan to interviewees; test a pre-order/discount offer for the batch + print pack. Do not assume willingness to pay from competitor prices alone.

---

## 9. Watchlist and triggers

| Competitor | What to watch | Trigger that would threaten Choun Por |
| --- | --- | --- |
| **Tevoda** | Payments going live; actual Pro conversion; adding more Khmer fonts, bleed/crop marks, CMYK, batch letters/certificates, more formal templates | If Tevoda adds print-grade PDF and broader typography, its breadth + distribution could dominate the formal segment too. |
| **RatFrame** | Adding ceremony/greeting templates or kbach frames; more Khmer fonts; improving PDF text/bleed | A general Khmer studio with stronger export/mobile/font import could absorb Choun Por's use case quickly. |
| **Hora Khmer** | Adding batch, custom fonts, print specs or brand kit; promoting cards inside its astrology audience | Large Khmer-first audience + adequate card tool could win casual and some organisational users. |
| **BayonStore** | Adding fonts/layouts/batch; AI background removal already present | Free marketplace traffic + improving tool depth erodes Choun Por's differentiation for casual users. |
| **iKhmer Chat** | Extending poster tool outside shops, adding greeting/formal templates or print export | Native apps + chat/shop ecosystem + multi-size could move into ceremonies. |
| **Khmer certificate tools (123 Toolbox, ToolKH, CertLeaf)** | Adding greeting posters, kbach templates or print PDF with bleed | They already own batch formal names; extending to posters would compete directly for schools/associations. |
| **AI image models (GPT Image, Nano Banana, etc.)** | Improving Khmer text accuracy; Khmer-language AI poster tools from Picsart/Promli/Homiwork/Canva | If AI reliably renders long Khmer text, the deterministic-text moat weakens; Choun Por's remaining moat is print/control/trust. |

---

## 10. Limitations

- Review is based on public pages, public app scripts and public configuration on **31 December 2026**. Competitor features/prices may change; I did not create accounts, pay for plans, run exports through their tools or inspect private APIs.
- Tevoda's public config reported `payments_ready: false` and `sandbox: true`; Pro and credit prices are published values, not confirmed live transactions. Its "High Print" resolution, frame count and export internals were not independently tested.
- Hora Khmer's page is dynamic; only publicly rendered text and visible frame gallery were reviewed. BayonStore's client-rendered page may expose additional controls beyond rendered text. RatFrame's PDF/font claims are from its public page, not a file audit.
- No traffic, revenue, download or customer-satisfaction data was available for any competitor. Statements about "distribution advantage" are based on visible funnels, not measured traffic.
- No primary interviews, surveys or usability tests were conducted for this report. Segments, pricing and demand are hypotheses to validate.
- The Khmer AI literature is recent and evolving; cited findings are directional evidence that text-to-image Khmer generation is unreliable, not a guarantee about every current or future model.
- The round 1 report's baseline (localStorage, 5 × 5 fonts, English-only, no PDF) is superseded by the current working tree; its competitive history and sources remain useful.

---

## 11. Sources reviewed (all accessed 31 December 2026)

**Direct and adjacent competitors**

- Tevoda — Khmer Poster Maker landing: https://tevodaos.com/tools/poster-maker/
- Tevoda — Khmer Poster Maker app: https://tools.tevodaos.com/poster/
- Tevoda — public app script (`app.js?v=18`) and public config: https://tools.tevodaos.com/api/public.php
- Tevoda — free tools index: https://tevodaos.com/tools/
- Hora Khmer — Greeting Card: https://horakhmer.com/greeting-card
- BayonStore — Khmer Wishing Letter Studio: https://bayonstore.com/utilities/wishing-letter
- BayonStore — free utilities: https://bayonstore.com/utilities
- BayonStore — about/FAQ: https://bayonstore.com/about
- RatFrame — Design Studio: https://ratframe.com/design-studio/
- iKhmer Chat — Poster: https://ikhmerchat.com/features/poster
- iKhmer Chat — FAQ: https://ikhmerchat.com/faq
- iKhmer Chat — About: https://ikhmerchat.com/about
- 123 Toolbox — Certificate Generator: https://123tool.app/certificate-generator
- ToolKH — Certificate Generator Pro: https://toolkh.rean.me/tools/certificate-generator-pro
- CertLeaf — bulk certificates (Cambodia): https://certleaf.com/en-kh

**Generic AI/template platforms**

- Picsart Flow — greeting cards (Khmer): https://picsart.com/km/design/greeting-cards/
- Picsart Flow — posters (Khmer): https://picsart.com/km/design/posters/
- Promli — AI greeting card (Khmer): https://promli.com/km/app/pictures/create/greeting-card
- Homiwork — AI greeting card (Khmer): https://homiwork.com/km/app/pictures/create/greeting-card
- Canva — AI Poster Generator: https://canva.com/ai-poster-generator
- Template.net — Khmer New Year templates: https://www.template.net/khmer-new-year
- Template.net — congratulations poster templates: https://template.net/posters/congratulations
- Seapik — Khmer templates: https://seapik.com/ai-design/khmer-maker

**Khmer AI/text evidence**

- Keo et al., "Visual Text Generation in Khmer Language: Challenges and Trends with Diffusion Models", ICDAR 2025 Workshops: https://l3i.univ-larochelle.fr/app/uploads/sites/12/2025/07/Visual20Text20Generation20inKhmer20Language.pdf
- Springer chapter record: https://link.springer.com/chapter/10.1007/978-3-032-09371-4_9
- "Do MLLMs Really Understand Low-Resource Khmer Documents? A Pilot Study on Khmer Document VQA" (2026): https://arxiv.org/html/2608.28635v1

**Print-readiness and calendar references**

- PDF24 — Prepare a PDF for a print shop: bleed, CMYK, PDF/X, fonts (updated Dec 2026): https://help.pdf24.org/en/prepare-pdf-for-print-shop
- VistaPrint — Poster resolution, bleed and CMYK: https://vistaprint.com/hub/poster-printing-preparation-guide
- OlingoPrint — Print-ready file checklist: https://olingoprint.com/en/print-ready-file-checklist
- GoldenPrint — File setup & print specs: https://goldenprint.net/file-setup
- Cambodia public holidays 2027 (cross-checked secondary sources): https://phnompenhnewsroom.com/cambodia-public-holidays-2027 ; https://visitcambodia.info/journal/cambodia-public-holidays-2027-travel-guide ; https://timeanddate.com/holidays/cambodia/2027

**Project baseline**

- `README.md`, `docs/market-research.md`, `src/data/presets.ts`, `src/hooks/usePosterWorkspace.ts`, `src/lib/exportPdf.ts`, `src/lib/exportPoster.ts`, `src/App.tsx`, `src/components/PosterLibrary.tsx` in this repository.
