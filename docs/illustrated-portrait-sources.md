# Illustrated portrait sources — licence review

Research date: 31 December 2026. Status: approved and implemented with Avataaars.

## Findings

| Source / creator | Verified licence at source | Fit for formal wishing posters | Attribution |
| --- | --- | --- | --- |
| **Avataaars — Pablo Stanley** | [Official site](https://avataaars.com/) says “Free for personal and commercial use.” The [repository](https://github.com/fangpenlin/avataaars/blob/master/LICENSE) carries an MIT licence with Pablo Stanley / Fang-Pen Lin copyright. | **Best fit.** Purpose-built half-body portraits, suit/blazer options, hair and skin variation, SVG output. Customizable to the existing gold/navy poster palette. | Preserve the repository copyright and MIT permission notice when bundling the artwork; add a source credit in the app notices as good practice. |
| **Open Peeps — Pablo Stanley** | [Official site](https://openpeeps.com/) explicitly releases the library under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), including commercial use and modification. | Friendly hand-drawn style, but ready-made examples are mostly full-body/casual. Would require composing a formal bust from parts. | Not required. Optional credit appreciated. |
| **Notionists — Zoish** | [Creator's Gumroad page](https://heyzoish.gumroad.com/l/notionists) states CC0. [DiceBear source record](https://www.dicebear.com/styles/notionists) agrees. | Loose black-line half-body avatars; distinctive but less formal and less suitable for gold ceremonial frames. | Not required. |
| **Miniavs — Webpixels** | [Figma source](https://www.figma.com/community/file/923211396597067458/miniavs-free-avatar-creator) and [DiceBear source record](https://www.dicebear.com/styles/miniavs) state [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). | Clean flat half-body portraits, but default clothing/expressions are casual. | Required: creator, source, licence and modification notice. |
| **Adventurer — Lisa Wischofsky** | [DiceBear source record](https://www.dicebear.com/styles/adventurer) states [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). | Playful illustrated heads; usually too cartoon-like for a formal institutional honouree portrait. | Required: creator, source, licence and modification notice. |

## Recommendation

Use **Avataaars** if the priority is a formal half-body sample portrait with a clear commercial-use grant. Bundle the SVG locally (no runtime API dependency), retain the MIT notice, and record the source in `public/THIRD_PARTY_NOTICES.txt`.

If the requirement is strictly **CC0 with no attribution conditions**, use **Open Peeps**, accepting a less formal hand-drawn look, or **Notionists**, accepting its sparse black-line style.

## Preview gallery

[Open the visual comparison](previews/portrait-source-review.html) and [view the screenshot](previews/portrait-source-review.png). The three Avataaars examples use deterministic seeds, blazer clothing, short hair, neutral expressions and warm ivory backgrounds. The other examples use default seeded options.

## Implemented asset

`public/images/sample-portrait.svg` is generated locally from Avataaars using the official DiceBear 11.x HTTP API and saved as a static 600 × 600 SVG. No runtime network request is made. Options: `seed=Professional`, navy blazer and shirt, short flat hair, default eyes/brows, smile, no accessories or facial hair, warm skin tone and ivory background. Source metadata is preserved inside the SVG; the MIT notice is in `public/THIRD_PARTY_NOTICES.txt`. The service-worker cache version was bumped for existing installations.

## Licence caveat

This report verifies the publicly stated artwork licences; it is not legal advice. Avatar licences do not grant rights to third-party trademarks or a real person's likeness. Keep the source licence evidence with the bundled asset, and re-check terms before future redistribution.
