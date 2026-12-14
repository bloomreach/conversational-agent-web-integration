[← Back to Chapter 8 — Customer service hand-over](08-customer-service-zendesk.md)

# 9. UX readiness checklist

Use this checklist to test the Conversational Agent on your own storefront before launch, and again after widget
releases and site changes. It covers what breaks *when the widget meets a specific site*: your overlays, CSS, page
templates, catalog and cart wiring, consent and tagging. It assumes the widget's own features work, and it doesn't
cover answer quality.

Run it with your Bloomreach contact at three points: preview sign-off, UAT, and post-launch spot checks.

---

## How to use this checklist

The integration is UX-ready when every **Must** check passes on your live templates, on desktop and mobile.

**Tiers**

- **Must**: blocks go-live. A shopper would be stuck, misled, or lose work.
- **Should**: fix before or shortly after launch. Noticeable friction, but there's a workaround.
- **Nice**: polish. Raises perceived quality; no task is blocked.

**Columns**

- **ID**: stable, never reused. The prefix is the area (LAY, STY, VP, PLC, CTX, CAT, CRT, ENV, EXP, LOC, REL).
  Use it when you report an issue, so the same problem isn't logged under different names.
- **Check**: the condition that must hold on your storefront.
- **Why it gets missed**: the usual cause. Use it to know where to look.
- **How to test**: the setup that exposes the problem. Most of these don't show up in a quick happy-path check.

Mark a check N/A only when the feature isn't enabled for your site (for example, add to cart), and note why.

---

## Before you test: build the site inventory

Most failures come from things on the site that the tester didn't know were there. Fill in this inventory before
the first run; the checks refer to it.

| Inventory item | What to list | Usually owned by |
|---|---|---|
| Overlays and popups | Email or coupon capture, exit-intent, promo banners, Bloomreach Engagement weblayers, cookie or consent banner, age gate, geo or store selector | Marketing, legal |
| Floating third-party widgets | Support chat, accessibility widget, feedback tab, loyalty or reviews launcher, back-to-top, sticky add-to-cart | E-commerce, CX |
| Drawers and modals the shopper can open | Mini cart, upsell or add-on modal after add to cart, quick view, size guide, mega menu, filter drawer | Web team |
| Page templates in scope | Every PDP and PLP variant: standard, bundle, gift card, personalized product, out of stock, sale, brand, search results, 0-result search | Web team |
| Pages out of scope | Pages with no launched use case. Cart and checkout are in scope only if the checkout use case is launched; account, order confirmation and 404 pages usually aren't | Web team |
| Shopper contexts | Logged in or out, store or price zone, currency, locale, membership tier | E-commerce |
| Tagging and consent | Tag manager, consent management platform and its categories, A/B testing tool, analytics destinations | Analytics |
| Environments | Staging URL, production URL, how testers see the agent before launch, CDN or cache layer | Web team |

**Devices.** Most integration issues show up on mobile. Test iOS Safari and Android Chrome (390px), an iPad or a
768–1024px window, and desktop at 1280 and 1440px.

**Environment.** Test on the site shoppers will actually use, usually your production site with the agent shown
only to testers. If you test on a staging site, rerun the Must checks on production before launch (ENV-04).
Staging and production often differ in overlays, tags and URLs.

**Tester mode.** Open any page with `?<name>=true` added to the URL, where `<name>` is a tester name from the
**Clarity Testers** parameter of the Global Tag in your Engagement project; if it isn't clear there, ask your
Bloomreach contact. This marks that browser as a tester on that domain, so do it once on each domain and subdomain
you test. If your project has a test agent, testers chat with it instead of the live one.

**Locales.** On multi-locale sites, spot-check one or two non-default locales (section 10). A full pass per
locale isn't required.

**If the agent doesn't appear.** Before reporting a bug, confirm the tester is in the test audience and the
treatment group. The weblayer also exits silently when its
[safety gates](../reference/weblayer-config.md#safety-metrics) or
[scheduling](../reference/weblayer-config.md#scheduling) say no.

Record a screen recording for every failure; layering problems are hard to describe in words.

---

## 1. Layering and overlap

This is the most common source of launch issues. Different teams own your overlays and set their `z-index`
independently, and many overlays appear only on a timer, on scroll or on exit intent, so a quick test never sees
them. The widget's stacking order is the [`zIndex`](../reference/widget-config.md#layout--positioning) setting.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| LAY-01 | The agent's launcher, proactive bubble, unread badge and minimized prompt panel never cover add to cart, price, variant pickers or other buy-box controls | They sit bottom-right by default, where many sites put the buy box or a sticky add-to-cart bar. Testers open the chat right away, so the closed states get little attention | Without opening the chat, scroll the PDP and PLP top to bottom on desktop and mobile. Tap every buy-box control near the launcher and confirm the tap reaches the control | Must |
| LAY-02 | Marketing popups and weblayers never cover the open chat or its input, and the agent never covers their close button | Coupon and email-capture layers often use the maximum `z-index`, are set up by marketing, and fire after a delay or on scroll | Force-trigger each overlay from the inventory with the chat open, then open the chat while each overlay is showing | Must |
| LAY-03 | Consent banner, age gate and legally required notices stay on top and clickable | The agent loads early and stacks above the banner, so the shopper can't accept cookies on mobile | Fresh session with cookies cleared, on mobile: try every banner button with the trigger visible | Must |
| LAY-04 | Your existing chat is removed, or both chats coexist as agreed | If the old chat isn't removed on every template, two launchers stack in the same corner, or both open at once. Removal is set with [Chatbot Replacement](../reference/weblayer-config.md#chatbot-replacement) | Agree whether the agent replaces your chat. Check removal on every template, or that both launchers are reachable and don't overlap | Must |
| LAY-05 | No collision with other floating elements, including the agent's own floating trigger when an embedded chat is open | Accessibility, feedback and loyalty widgets also default to bottom-right, and a floating trigger can overlap an embedded chat on the same page | Scroll each template top to bottom at every width; screenshot the bottom corners | Must |
| LAY-06 | Drawers and modals the shopper opens appear above the chat, and the chat is usable after they close | The mini cart, upsell modal, size guide or quick view open behind the chat, or close and leave the chat unclickable | With the chat open, open each drawer or modal from the inventory, including the one that opens on its own after add to cart | Must |
| LAY-07 | A `z-index` fix for one conflict doesn't create another | Fixes are often scoped to one breakpoint or one element: the agent raised above a site survey, or lowered under a tooltip on mobile only | After any `z-index` change in the widget settings or your CSS, rerun LAY-01 to LAY-06 at every width | Must |

---

## 2. Style isolation

You brand the widget through the font and the 11 [color settings](../reference/widget-config.md#colors); anything
those settings don't cover keeps Bloomreach's default look. The widget renders into your page's DOM, not a shadow
root, so your site's CSS can still reach it. Menus render directly into `document.body`, outside the widget's
container. See [Chapter 2](02-style-the-widget.md) for how to write overrides.

For STY-03 and STY-04, use a browser accessibility checker such as the free
[axe DevTools](https://www.deque.com/axe/devtools/) extension, or the
[Accessibility Insights for Web](https://accessibilityinsights.io/docs/web/overview/) extension, whose **Tab stops**
view draws the keyboard path. A checker sees only what is on screen, so open each state before you scan it.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| STY-01 | Your site's CSS doesn't change widget elements, including the menus rendered outside the widget | Site rules with higher specificity or `!important` win over the widget's own styles. Menus sit outside `#cocoaas_chat_wrapper`, so plain site rules reach them too | Compare the input, buttons, chips, cards and header menu with the widget's default look; look for changed padding, borders, fonts and icon sizes | Must |
| STY-02 | Elements outside the color settings still fit your brand | Only the font and colors are configurable. Other elements keep Bloomreach's defaults and can look off-brand next to the customized ones | Open the chat, mini PDP, compare view and feedback survey; list any element still in default colors and decide whether to [override it](02-style-the-widget.md#23-write-overrides-that-win) | Must |
| STY-03 | Contrast still passes with your colors | Brand color used for chip text or links inside messages, light placeholder text, white text on light brand buttons | Scan the open chat with an answer that has products, the mini PDP, the header menu and, if you use customer service hand-over, its form. Checkers skip placeholder text, hover states and focus outlines: check those by hand, 4.5:1 for text and 3:1 for outlines | Must |
| STY-04 | Keyboard focus is still visible on every widget control | A site-wide `outline: none !important` rule removes the widget's [keyboard focus outline](../reference/styles.md#keyboard-focus), or an override hides a button | Press Tab through the badge, the open chat, a product card, the header menu and the mini PDP; every stop shows an outline and nothing is skipped | Should |

---

## 3. Viewport and device

Your font sizes, viewport settings and real devices change how the widget behaves.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| VP-01 | The chat opens in the agreed size and state on each device, and opens on its own only from the planned triggers (for example a shopper action, scroll depth or time on page) | The size is set per device, and the [initial state](../reference/widget-config.md#initial-state) decides whether the widget restores the shopper's last state on later pages. A half-screen chat on mobile hides most of each answer; an unplanned auto-open takes over the page | Fresh session per device: note the trigger state on load, the size on first open, and the state on the next page. Then fire each planned auto-open trigger once and confirm the chat opens only on those | Must |
| VP-02 | In-between widths get a sensible layout | Testing covers 390px and 1440px only; at 768–1024px the desktop panel squeezes the page, or the mobile layout stretches | iPad portrait and landscape, a 1024px desktop window, and split-screen | Should |

---

## 4. Placement and triggers

Placement is usually set up against one good-looking template. Real catalogs have dozens of variations. See
[Chapter 1](01-triggers.md) for how triggers are placed.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| PLC-01 | The trigger appears on every in-scope template, not just the main one | Page detection and the [`PARAM_parentElement`](../reference/weblayer-config.md#shared-all-templates) selector are set up against the standard PDP and PLP; bundles, gift cards, brand pages and search results use different markup | Visit one URL per template in the inventory; confirm the trigger and prompts load | Must |
| PLC-02 | Embedded triggers show questions on every page they target | An embedded trigger with no questions [hides itself](../reference/weblayer-config.md#review-questions-pdp-embedded--interaction-embedded--embedded-chat) and sends a `clarity_warning` / `no_questions` event instead of showing an empty box. Without fallback questions, it silently doesn't show on pages with no generated questions | Confirm `PARAM_fallbackQuestions` is set. Load a new or sparse PDP and a low-result PLP and check the trigger shows; check your [tracked events](../reference/analytics-events.md#clarity_warning) for `no_questions` | Must |
| PLC-03 | Exactly one widget and one set of triggers per page | The agent is loaded twice (tag manager plus hardcoded), or a trigger fires its show event more than once | Count `#cocoaas_chat_wrapper` elements after load and after 3 in-site navigations; watch the [`ClarityTrigger:show`](../reference/hooks.md#trigger-hooks) events | Must |
| PLC-04 | Page targeting still matches after your site changes | Targeting relies on URL lists and CSS selectors. A new URL structure, template redesign or new locale path silently drops the agent from pages | Rerun PLC-01 after any site release; watch week-over-week agent show counts per page type for sudden drops | Must |
| PLC-05 | Testers see the agent on every URL format they'll use | The test setup doesn't carry over to another domain or subdomain. Testers can also mistake test mode for the agent being live for everyone | Open one URL per subdomain and locale; confirm a tester sees the agent and a non-tester doesn't | Should |
| PLC-06 | Embedded prompts don't push buy-box controls after the page loads | Embedded triggers render once their parent element appears, after the page loads, so content below them moves. A shopper reaching for add to cart can tap the prompts instead | Throttle the network to Slow 4G; load the PDP and PLP and watch where the prompts land. If add to cart moves, reserve space for the prompts in your layout | Must |
| PLC-07 | Custom launch flows show their message reliably | Sites that open the chat from a URL parameter or their own script and [send a message](../reference/runtime-api.md) can call `window.CLARITY` before it exists, so the message disappears | Trigger each custom flow in a fresh session and a returning session; confirm the message is still there after the chat opens | Should |

---

## 5. Page context and navigation

The agent only knows what your page tells it: the [`productIds`](../reference/weblayer-config.md#product-context)
and [`getContext()`](../reference/widget-config.md#getcontext-contextfields) context. That context is usually wired
for the first page load and missed on everything that changes afterwards.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| CTX-01 | The current product updates when the shopper moves to another product without a full page load | On single-page-app navigation, quick views and recommendation carousels, the page's product ID isn't updated, or is updated late, so the agent keeps talking about the previous product | PDP A → click a recommendation that loads PDP B in place → ask "what's this made of?". Repeat from a quick view on a PLP | Must |
| CTX-02 | The selected variant reaches the agent when the shopper changes it | If the shopper changes color or size and the context isn't updated, the agent keeps the original variant | Pick a non-default color, then ask about "this one" or add it to cart from the chat | Must |
| CTX-03 | Links from the chat keep the shopper in the right place | Links point to production from staging, drop the locale path or store parameter, or use a different host (www vs m.) that loses the session | From staging and from a non-default locale, click a product link and a policy link; check host, path and parameters | Must |

---

## 6. Catalog data in the chat

Product cards and the agent's answers come from the catalog, not the page. Any gap between the two shows up as a
wrong price or a dead link in front of the shopper.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| CAT-01 | The prices on cards and the prices the agent quotes both match the PDP for the same shopper, including sale, member, zone and tax-inclusive prices | Cards and the agent get prices [through different paths](06-context-aware-pricing.md#why-the-card-and-the-agent-can-show-different-prices). [`fn.getProductPrices`](03-customize-components.md#fngetproductprices) changes only what the card shows; the agent keeps the catalog price. Shopper-specific prices reach the agent only through [context-aware pricing](06-context-aware-pricing.md), and only for registered price attributes. A price the widget can't read as a number, such as `12,99`, isn't shown on the card | List which prices your site shows to whom, and how each reaches the widget. Then, for on-sale, member and zone-priced products, compare the card price and the price the agent quotes against the PDP, logged in and logged out | Must |
| CAT-02 | Availability matches the site | Availability isn't a required catalog field. Many catalogs have no availability field, or one that isn't used to filter products. Some feeds drop unavailable products instead of updating them, so the old record stays available. Catalogs usually refresh once a day, so same-day stock changes lag | Ask your Bloomreach contact which catalog field marks availability and whether unavailable products are filtered out. If none does, record it as a known limitation. If one does, ask the agent for products that are out of stock, discontinued or recently removed | Must |
| CAT-03 | Card links and add to cart use IDs your site accepts | A product and variant ID mismatch sends the shopper to a 404 or the wrong variant, or makes add to cart fail silently | Click through 10 cards across categories; add a variant product to cart | Must |
| CAT-04 | Product images load at the right size | A wrong CDN domain, hotlink protection or a missing resize parameter returns broken or oversized images. [`fn.getProductImageUrl`](03-customize-components.md#fngetproductimageurl) can fix the URL | In the network panel on a carousel answer, every image returns 200 at a reasonable size | Should |
| CAT-05 | Custom product cards, if you use them, support the same flows as the default cards | Custom cards can miss flows the default cards handle, such as clicks in compare mode or variant review data | For each [custom card](03-customize-components.md#component-overrides), run compare, variant selection, add to cart and reviews as you would on the default cards | Must |

---

## 7. Cart (optional)

Run this section only if add to cart from the chat is enabled; otherwise mark it N/A. Add to cart from the chat
calls your own cart code through [`fn.addToCart`](03-customize-components.md#fnaddtocart). The add itself usually
works; what your site does afterwards is where issues appear.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| CRT-01 | Your cart UI updates after add to cart from the chat | The function adds the item but doesn't fire your site's cart-refresh event, so the header count, mini cart and free-shipping bar stay stale until reload | Add from the chat; check the header count, mini cart and any threshold bar without reloading | Must |
| CRT-02 | Products that can't be added from the chat send the shopper to the PDP | Required add-ons, personalization fields, bundles, maximum quantities or age-restricted items fail or are added incorrectly | Try add to cart on one product of each type you sell | Must |

---

## 8. Loading, environment and consent

How the widget reaches the page. Most of these issues show up only on a fresh session, a slow connection or the
first day in production.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| ENV-01 | The agent respects the shopper's consent choice | The tag isn't gated by your consent management platform, or declining leaves an empty trigger or a broken prompt panel | Fresh session: decline all, accept all, accept only necessary; check the network calls and the UI each time | Must |
| ENV-02 | The trigger's parent element is ready in time on slow loads | The weblayer waits [`PARAM_waitForElementsTimeout`](../reference/weblayer-config.md#lifecycle) (3 s by default) for the parent element. On slow or late-rendering pages it gives up, and the trigger silently doesn't show | Throttle the CPU 4x and the network to Slow 4G; hard-reload the PDP and PLP 5 times each and confirm the trigger shows every time | Must |
| ENV-03 | Your content security policy allows the widget everywhere it runs | A stricter policy on some templates (often account or search pages) blocks scripts, fonts or API calls | Check the console for CSP violations on every in-scope template | Must |
| ENV-04 | Production matches what was signed off on staging | Production has a different widget version, settings, data sources or placement, or still points to staging endpoints | On launch day, rerun the Must checks from sections 1, 4 and 7 on production | Must |

---

## 9. Analytics and A/B testing

A broken event or a leaky control group won't show up during UAT, but it invalidates the test result. Check these
before traffic is split. See [Chapter 4](04-track-events.md) for the events.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| EXP-01 | No other experiment overlaps the agent's audience | Two global experiments on the same audience overwrite each other's assignment, so the agent disappears for part of the treatment group, sometimes on one device only | List every running Bloomreach and site experiment; confirm no audience overlap; check a treatment-group tester on each device | Must |
| EXP-02 | Add to cart from the chat is counted once in each tool | Both your function and the widget send an add-to-cart event, or neither reaches your analytics | Add from the chat; inspect the events sent to Bloomreach and to your analytics | Must |

---

## 10. Localization

Spot checks for multi-locale sites; skip them for single-language, single-currency sites. Pick one or two
non-default locales, ideally the one with the longest strings and one with a different template. Layout can break
on a single locale only.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| LOC-01 | The layout checks from sections 1 and 4 still pass on the spot-checked locale | Locale sites often use different templates, banners and widgets than the default site | Run LAY-01 and PLC-01 on the chosen locale's PDP and PLP | Nice |
| LOC-02 | Every system string is in the site's language | Answers are translated, but placeholders, buttons, errors, disclaimers and tooltips fall back to English. See [`ui.translation`](../reference/widget-config.md#uitranslation) | Trigger an error, the empty state and the out-of-stock state on the chosen locale | Nice |
| LOC-03 | Prices, numbers and units use the locale's format | Currency symbol position, decimal comma, or metric vs imperial units follow the feed instead of the site | Compare one product's card with its PDP on the chosen locale | Nice |

---

## 11. After each widget release

Releases reach your site with no change on your side. They reach Bloomreach environments one after another, so
test once your environment runs the new version; your Bloomreach contact can tell you which version that is.
[`CHANGELOG.md`](../CHANGELOG.md) lists what changed in the documented contract with each release. Run REL-01
after every release, and REL-02 to REL-04 when the changelog lists changes that touch your customizations.

| ID | Check | Why it gets missed | How to test | Tier |
|---|---|---|---|---|
| REL-01 | The agent still loads and behaves as before on your production site | A release can change how the widget loads or what it shows, and nobody looks until a shopper complains | On desktop and mobile: the trigger shows on the PDP and PLP, the chat opens, and a message gets an answer with the usual loading state | Must |
| REL-02 | Your custom styles still apply | Only the classes and variables in [`styles.md`](../reference/styles.md) are a stable contract. Overrides keyed to anything else can stop matching in any release | When the changelog lists style changes, rerun STY-01 to STY-04 and LAY-01 on production. Move any override that targets an undocumented class to a documented one | Must |
| REL-03 | Your custom components and functions still work | A moved configuration field, new hook parameter or changed event field breaks custom cards, add to cart or tracking | When the changelog lists configuration, hook or event changes, rerun CRT-01, CAT-03, CAT-05 and EXP-02 | Must |
| REL-04 | New default behavior doesn't collide with your setup | Releases can change defaults on live sites, such as the widget size when a trigger opens it, how close and minimize behave when embedded, or when the loading text appears | Read the changelog for new defaults; open the chat on the PDP and PLP on mobile and desktop | Should |

---

## Scoring and sign-off

Don't go live while any applicable Must check fails. Log every Should failure with an owner and a date.

| Result | Rule |
|---|---|
| Ready | All Must checks pass; at least 80% of Should checks pass; open Should items are logged |
| Ready with conditions | All Must checks pass; under 80% of Should checks pass; a fix plan is agreed before go-live |
| Not ready | Any Must check fails on any tested device or browser |

After launch, run REL-01 after every widget release, the rest of section 11 when the changelog lists changes that
touch your customizations, and PLC-01, PLC-04 and section 1 after any site redesign or new marketing overlay.

- [ ] Preview sign-off
- [ ] UAT sign-off
- [ ] Post-launch spot check (2 weeks after go-live)

**Not covered here:** the widget's own features, visual design, answer accuracy and relevance, AI Mode and
customer service hand-over.

---

[← Chapter 8 — Customer service hand-over](08-customer-service-zendesk.md) · [Chapter 10 — Mobile AI Mode →](10-mobile-ai-mode.md)
