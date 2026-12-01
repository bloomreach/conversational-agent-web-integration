[← Back to Chapter 4 — Track events](04-track-events.md)

# 5. Side Panel (Desktop AI Mode)

Desktop AI Mode turns the Clarity chat widget into a resizable side panel on desktop. Instead of floating over the page, the widget becomes a column on the left or right edge of the viewport and the page's own content is pushed to the other side. Shoppers keep browsing while the conversation stays open next to them.

This guide is for the developer who integrates the widget on a storefront. It is split by who does what:

- **Part 1 — Weblayer settings** are set in the Engagement weblayer (`window.CLARITY_WEBLAYER_CONFIG`) by your Bloomreach contact ([who changes the weblayer](./README.md#how-the-widget-reaches-your-page)). No storefront deployment is needed for them.
- **Part 2 — Your web page code** lists what the storefront codebase itself has to provide.
- **Part 3 — Example** shows the page-side code for product clicks and search results on a React (Next.js) storefront.
- **Part 4 — Multi-page storefronts** covers sites where every navigation is a full page load.
- **Part 5 — Alternative** covers mounting into a container of your own instead, for layouts the built-in side panel cannot produce.

This feature is for desktop: the widget does not check the viewport itself, so target the weblayer at desktop devices. The widget injects everything it needs into the page: no host markup or container element is required, and the only CSS your page needs is `body { margin: 0 }` ([2.1](#21-page-layout-checklist-required)).

> **Not the same as the "AI Mode" widget template.** `widget.ui.desktopTemplate: 'ai_mode'` (this guide) is a layout for the default widget. `widgetTemplate: 'ai_mode'` selects a different widget bundle (the full-screen conversational search). Leave `widgetTemplate` unset when following this guide.

**Prerequisites**

- The default Clarity widget is already delivered to the page through an Engagement weblayer.
- One widget template per page. All triggers on a page share the same widget, so keep `widgetTemplate` unset on every trigger of the page.

## Who does what

| Feature | Weblayer setting | Page code |
|---|---|---|
| Side panel layout | [`widget.ui.desktopTemplate`](#11-turn-on-the-side-panel), [`widget.ui.desktopTemplateOptions`](#12-panel-options) | [Layout checklist](#21-page-layout-checklist-required) |
| Product clicks routed through your SPA router | [`widget.ui.fn.goToProductPage`](#13-route-product-clicks-through-your-router) | [Router bridge](#25-expose-your-spa-router) |
| Search results shown on your own product grid | [`widget.ui.fn.hideSearchResultCarousels`](#14-hand-search-results-to-the-page) | [Results listener](#23-render-widget-search-results-on-your-own-grid) |
| Page context (current product, category) | [`productIds`, `pageType` or `getContext`](#15-page-context) | [Live page data](#24-expose-live-page-context) for single-page apps |
| PDP awareness (product questions, context banner) | [`showPDPEnterQuestions`, `showContextStateChange`](#16-pdp-awareness-flags) | Same as page context |
| Panel kept open across full page loads (multi-page sites) | [Show the widget on every page](#41-what-happens-on-a-page-load) | [Results across a page load](#43-search-results-across-a-page-load) |

---

## Part 1 — Weblayer settings

Everything in this part goes into `window.CLARITY_WEBLAYER_CONFIG`. Keys under `widget.ui` are passed to the widget as its `ui` config; see [`weblayer-config.md`](../reference/weblayer-config.md#widget--clarity-widget-settings) for the full list of `widget` fields and [`widget-config.md`](../reference/widget-config.md) for every `ui` field.

### 1.1 Turn on the side panel

```javascript
widget: {
  ui: {
    desktopTemplate: 'ai_mode',
  },
}
```

With this set, the widget mounts as a column next to the page content. Everything already in `<body>` — including your site header and footer — moves into the other column. If they need to stay outside the split, mount into a container of your own instead: see [Part 5](#part-5--alternative-mount-into-your-own-container).

The panel starts collapsed (width 0) and slides open when the chat opens; it collapses again when the chat is closed, minimized or hidden. While open, a thin handle on the panel's inner edge lets the shopper drag it wider or narrower. The header's close button is hidden in the side panel unless [`ui.showCloseWhenInElement`](../reference/widget-config.md#display-toggles) is set.

### 1.2 Panel options

All options are optional. The values below are the defaults, so this block only needs the keys you change.

```javascript
widget: {
  ui: {
    desktopTemplate: 'ai_mode',
    desktopTemplateOptions: {
      chatContainerPosition: 'right', // default
      width: '470px',                 // default
      minWidth: '360px',              // default
      maxWidth: '80vw',               // default
      useMargin: false,               // default
    },
  },
}
```

| Option | Default | Description |
|---|---|---|
| `chatContainerPosition` | `'right'` | `'left'` or `'right'`: the edge the panel occupies. The page content is pushed to the other side. |
| `width` | `'470px'` | Panel width while open. Any CSS width value. |
| `minWidth` | `'360px'` | Lower limit, also the lower clamp while the shopper drags the handle. |
| `maxWidth` | `'80vw'` | Upper limit, also the upper clamp while dragging. Use `px` or `vw`, not `%`: a percentage would resolve against the panel's own box. |
| `useMargin` | `false` | `true` makes room for the panel with a margin on `<html>` instead of moving the page's content into a column; see [With `useMargin`](#with-usemargin). |

A width the shopper set by dragging is kept only while the panel is open. When the chat closes, the panel returns to `width` on its next open.

### 1.3 Route product clicks through your router

When a shopper clicks a product in the chat, the widget opens the product URL: in a new tab by default on desktop ([`ui.openPdpInNewTab`](../reference/widget-config.md#feature-flags)), or in the same tab, which reloads the page. On a single-page app you can keep the shopper in the same tab with the panel open by taking over the navigation:

```javascript
widget: {
  ui: {
    fn: {
      goToProductPage: (variant, config) => {
        const url = new URL(config.parentProduct.url, window.location.href)
        window.__clarityRouter?.push(url.pathname + url.search + url.hash)
      },
    },
  },
}
```

`variant` is the clicked item, `config.parentProduct` is the product that owns it (the same product when there is no separate variant), and `config.source` is where the click came from (`'product_card'`, `'mini_pdp_product'`, …). Analytics events and the "Now viewing product …" banner are still produced by the widget; only the navigation is yours. `window.__clarityRouter` is provided by the page, see [2.5](#25-expose-your-spa-router).

Links inside assistant text messages do not go through `goToProductPage`; they open as normal links. See [`ui.pdpLinkRegex`](../reference/widget-config.md#feature-flags), [`ui.openPdpInNewTab`](../reference/widget-config.md#feature-flags) and [`ui.fn.getLinkOptions`](./03-customize-components.md#fngetlinkoptions) for how those links are handled.

### 1.4 Hand search results to the page

On a storefront with its own product grid, the page renders the search results instead of the chat. This is the default once `desktopTemplate: 'ai_mode'` is set. For every result batch that came from a plain search (`result_source: 'SEARCH'`) the widget then:

- does not render the carousel or its "Compare" button in the chat,
- fires the `searchedProducts` hook and dispatches a `Clarity:searchedProducts` event on `window` carrying the products.

Your page has to listen for that event and show the products; see [2.3](#23-render-widget-search-results-on-your-own-grid). Other product batches (`SIMILAR_PRODUCTS`, `SEARCH_AND_SIMILAR_PRODUCTS`, the initial message's products) are unaffected and stay in the chat.

A product detail page usually has no results grid. To keep search results in the chat there, decide per page:

```javascript
widget: {
  ui: {
    fn: {
      hideSearchResultCarousels: () => document.body.dataset.pageType !== 'pdp',
    },
  },
}
```

While it returns `false`, search results render in the chat like any other carousel and are not sent to the page. While it returns `true`, or when it is not set, throws or returns anything but a boolean, they are handed to the page as described above. To keep every carousel inside the side panel, return `false` everywhere. See [`fn.hideSearchResultCarousels`](./03-customize-components.md#fnhidesearchresultcarousels).

If you prefer a callback over a DOM event, register the hook in the weblayer instead:

```javascript
widget: {
  hooks: {
    version: 'WBL_BUNDLE',
    searchedProducts: (a) => {
      // a.products_data, a.from_history — same payload as the window event's detail
    },
  },
}
```

The callback is called while this weblayer's banner is the active source; to set it once for every weblayer on the page, see [Hooks on a weblayer page](../reference/hooks.md#hooks-on-a-weblayer-page). The window event fires whichever weblayer is active.

### 1.5 Page context

The widget asks the page for its context (current product, cart, category) through two functions, `getContext()` and `getCategoryInfo()`. The weblayer builds them for you from flat fields:

```javascript
productIds: ['SKU-1305'],
productIdsType: 'item_id',
widget: {
  pageType: 'pdp',
  // optional
  pdpUrl: window.location.href,
  plpCategoryName: 'Running shoes',
  plpCategoryDescription: 'Lightweight shoes for road running',
  urlQueryParams: window.location.search,
},
```

| Field | Feeds | Notes |
|---|---|---|
| `productIds` + `productIdsType` | `getContext().currentItemId` / `currentItemIds` | With `pageType: 'pdp'` (or a single id with `pageType` unset), the id becomes `currentItemId`, which the PDP flags in 1.6 rely on. |
| `widget.pageType` | — | `'pdp'`, `'plp'` or `'cart'`. Decides how `productIds` is sent (`'pdp'` makes the first id `currentItemId`, any other value sends them as `currentItemIds`) and whether a PDP Embedded question is scoped to that product. |
| `widget.pdpUrl` | `getContext().pdpUrl` | Optional. The current product page URL. |
| `widget.plpCategoryName`, `plpCategoryDescription`, `urlQueryParams` | `getCategoryInfo()` | Optional. The listing page's category, used to answer category questions. |

These flat fields are read once, when the weblayer runs. On a site where every navigation is a full page load, that is enough: the weblayer runs again on the new page. On a single-page app the panel stays open while the shopper navigates, so the values would go stale. In that case pass functions that read live page data instead:

```javascript
widget: {
  getContext: () => ({
    currentItemId: window.clarityPage?.currentProductId,
    currentItemIdsType: 'item_id',
    pdpUrl: window.location.href,
  }),
  // optional
  getCategoryInfo: () => ({
    plpCategoryName: window.clarityPage?.currentCategoryName,
  }),
},
```

`getContext` and `getCategoryInfo` are top-level `widget` fields, not `widget.ui.fn` entries. The page side of this is described in [2.4](#24-expose-live-page-context).

### 1.6 PDP awareness flags

With the panel open next to the page, the shopper moves between product pages while the chat stays visible. Two flags make the widget react to that.

```javascript
widget: {
  ui: {
    showPDPEnterQuestions: true,
    showContextStateChange: true,
    // optional
    stateText: {
      userActionProductClick: 'Now viewing product {product_title}', // default
    },
  },
}
```

**`showPDPEnterQuestions`** — while the chat is open: when the widget initializes on a page, whenever the chat is opened, and on every SPA route change (`history.pushState` / `replaceState` / `popstate`), it compares `getContext().currentItemId` with the last product it told the backend about. If the product changed, it sends the new context followed by a product-view event, and the backend answers with that product's questions as quick replies under a "Now viewing product …" banner. This works for shoppers who already have a conversation: viewing a page never starts a new chat, so a shopper who has not sent a message yet sees nothing from this flag. The check is skipped when the chat is opened by a trigger that sends a message at the same time (such as a PLP banner), because that message already carries the new context. After a route change the widget waits up to 3 seconds for `getContext().currentItemId` to change, so a `getContext` that reads the product off the DOM has time to see the new page. Only one announce runs at a time; a second trigger arriving while one is in flight is ignored.

**`showContextStateChange`** — shows a "Page context updated" banner in the chat each time the context sent to the backend has a different product than the previous one. The first context of a conversation never shows the banner. The text is the translation key `pageContextUpdated`; override it through [`widget.ui.translation`](../reference/widget-config.md#uitranslation).

**`stateText.userActionProductClick`** — optional. The banner text for product views and in-widget product clicks. `{product_title}` is replaced with the product's title.

Both flags depend on `getContext()` returning the current product. On a single-page app that means the live-data function from 1.5 and the page work in [2.4](#24-expose-live-page-context).

---

## Part 2 — Your web page code

### 2.1 Page layout checklist (required)

When the side panel is on, the widget restructures the page on load:

```
body
└── #cocoaas-desktop-ai-mode-host              flex row, height: 100dvh (children swapped when the panel is on the left)
    ├── #cocoaas-desktop-ai-mode-page-content     everything that was in <body>, moved here
    │                                             flex: 1; overflow-y: auto
    └── #cocoaas-desktop-ai-mode-widget-wrapper   the panel column (resize handle + widget)
          └── #cocoaas-desktop-ai-mode-widget-mount
```

All of `<body>`'s existing children are moved into `#cocoaas-desktop-ai-mode-page-content`, which scrolls on its own. Set `body { margin: 0 }`: the host is exactly `100dvh` tall, so `<body>` and `window` then no longer scroll. Check the following in your page before enabling the panel:

- **Scroll handling.** Code that reads or listens to `window` / `document` scroll (`window.scrollY`, `scroll` listeners on `window`, `window.scrollTo`, "back to top" buttons, infinite-scroll triggers) has to target `#cocoaas-desktop-ai-mode-page-content` instead. Elements with `position: sticky` still work because they stick inside the scrolling container.
- **`position: fixed` elements.** They stay relative to the viewport, so a fixed header or cookie bar will overlap the panel column. Either constrain them to the page-content box or accept the overlap.
- **Selectors and scripts that assume `<body>` children.** `body > .app`, `document.body.firstElementChild`, scripts that walk up to `<body>`, or code that assumes the framework's root element is a direct child of `<body>` need review. Elements that scripts append to `<body>` after load (modals, chat overlays, cookie banners) land outside the host; they are fine when they use `position: fixed`, and otherwise end up below the full-height host, out of view.
- **Full-height layouts.** A root element styled `min-height: 100vh` now lives inside a scrolling box and behaves as expected. `height: 100vh` on the root is also fine, but content taller than the viewport scrolls inside the page-content box, not the window.

The panel column carries these classes, in case you want to style around it:

| Selector | When |
|---|---|
| `#cocoaas-desktop-ai-mode-widget-mount.cocoaas-desktop-ai-mode-open` | While the chat is open. |
| `#cocoaas-desktop-ai-mode-widget-mount.cocoaas-desktop-ai-mode-dragging` | While the shopper drags the resize handle. |
| `#cocoaas-desktop-ai-mode-widget-wrapper.cocoaas-desktop-ai-mode-side-left` / `-side-right` | While the chat is open: which edge of the panel faces the page content (border side). |

The full tree is in [`styles.md`](../reference/styles.md#desktop-ai-mode-side-panel-cocoaas-desktop-ai-mode-).

#### With `useMargin`

With [`useMargin: true`](#12-panel-options) the widget leaves the page's markup where it is:

```
html                                              margin and max-width set while the panel is open
└── body
    ├── …                                         your page, unchanged
    └── #cocoaas-desktop-ai-mode-host.cocoaas-desktop-ai-mode-margin-layout
        └── #cocoaas-desktop-ai-mode-widget-wrapper   position: fixed, full height, on the panel's edge
              └── #cocoaas-desktop-ai-mode-widget-mount
```

While the panel is open, `<html>` gets an inline margin on the panel's side as wide as the panel, and a matching `max-width`. `window` keeps scrolling, with its scrollbar on the viewport's edge, and a closed panel leaves `<html>` as your page styled it. The checklist above and `body { margin: 0 }` do not apply. Check these instead:

- **`position: fixed` elements.** They stay relative to the viewport, so a fixed header reaches across the panel. The panel's current width is in `--cocoaas-desktop-ai-mode-panel-width` on `<html>` (`0px` while closed); use it to keep them clear, on the side the panel is on:

  ```css
  .site-header { right: var(--cocoaas-desktop-ai-mode-panel-width, 0px) }
  ```

- **Stacking.** The panel has no `z-index`, so your modals, drawers and anything else with a positive `z-index` paint over it. To change that, set a `z-index` on `#cocoaas-desktop-ai-mode-widget-wrapper`.
- **Content wider than the room left.** An element with a fixed width, a `min-width` or `width: 100vw` does not shrink with the page and overflows it.

The classes in the table above are the same.

### 2.2 Open, close and observe the panel from page code (optional)

The panel follows the widget's state: it opens when the chat is opened and collapses when the chat is closed, minimized or hidden. Any button on your page can drive it through the Clarity API:

```javascript
await window.CLARITY?.call('open_chat')          // open the chat, panel slides open
await window.CLARITY?.call('close_chat')         // minimize, panel collapses
await window.CLARITY?.call('hide_badge', { log: true })  // hide entirely, panel collapses
```

While the widget is hidden, for example on a page where only a trigger shows it, `open_chat` opens the chat out of
sight and the panel stays collapsed; call `show_badge` first.

To react to the panel opening or closing, listen for the state event:

```javascript
window.addEventListener('ClarityState:widgetState', (event) => {
  const state = event.detail?.state  // 'hidden' | 'minimized' | 'opened' | 'maximized'
  const panelOpen = state === 'opened' || state === 'maximized'
})
```

See [`runtime-api.md`](../reference/runtime-api.md) for all actions.

### 2.3 Render widget search results on your own grid

Needed when search results are [handed to the page](#14-hand-search-results-to-the-page) (the default under `desktopTemplate: 'ai_mode'`). Listen for the `Clarity:searchedProducts` event, keep the products, and show them on your results page. In the Next.js example, [`ClarityBridge.jsx`](../examples/side-panel/react/ClarityBridge.jsx) listens and navigates to the results page, and [`SearchResults.jsx`](../examples/side-panel/react/SearchResults.jsx) shows the products. The products are stored under a key that is also put in the results URL, so every answer gets its own URL and a new answer while the shopper is already on the results page still updates it.

Event payload (`event.detail`):

| Field | Description |
|---|---|
| `products_data` | Array of batches: `{ rephrased_query?, result_source?, data: [...] }`. Every batch in it is a `result_source: 'SEARCH'` batch the widget did not render. |
| `products_data[].data[]` | The products. Each has `id`, `title`, `url`, `image`, `price`, `originalPrice`, `variants` and the merchant attributes configured for the persona. |
| `from_history` | `true` when the widget is replaying an existing conversation on page load. Skip those so a reload does not navigate the shopper away. |

Notes for the product mapping:

- `price` is the current price. `originalPrice`, when present, is the pre-discount price to show crossed out.
- `url` is the product page URL from your catalog.
- The products are kept in memory only, so a reload of the results page finds none; to keep them across a page load, see [4.3](#43-search-results-across-a-page-load).

### 2.4 Expose live page context

Needed for the [page context](#15-page-context) functions and the [PDP awareness flags](#16-pdp-awareness-flags) on a single-page app. The widget reads the page context only through `getContext()` and `getCategoryInfo()`, never from the URL; route changes only tell it when to call them again (see below). Your page has to keep the data those functions read up to date on every navigation.

A simple pattern is one global object that every page view writes to on mount:

```javascript
// product page
useEffect(() => {
  window.clarityPage = { ...window.clarityPage, currentProductId: product.id, currentCategoryName: undefined }
  return () => {
    window.clarityPage = { ...window.clarityPage, currentProductId: undefined }
  }
}, [product.id])

// category page
useEffect(() => {
  window.clarityPage = { ...window.clarityPage, currentProductId: undefined, currentCategoryName: category.name }
}, [category.name])
```

The weblayer's `getContext` / `getCategoryInfo` functions from 1.5 then read `window.clarityPage`. Clear `currentProductId` when leaving a product page, otherwise the widget keeps treating the last product as the current one.

The widget reads the context when it initializes, when the chat is opened, before every message the shopper sends, and — with `showPDPEnterQuestions` on — after every SPA route change. It detects route changes by wrapping `history.pushState` / `replaceState` and listening for `popstate`, so any router that goes through the History API is covered without you wiring anything up. It then waits up to 3 seconds for `getContext().currentItemId` to report the new product, which is enough for a store that updates the global in a mount effect. A `getContext` that needs longer than that (for example one waiting on its own fetch) will miss the announce for that navigation.

### 2.5 Expose your SPA router

Needed when [`goToProductPage`](#13-route-product-clicks-through-your-router) is set. Publish a router object on `window` so the weblayer function can call it; for Next.js (app router), [`ClarityBridge.jsx`](../examples/side-panel/react/ClarityBridge.jsx) does it from a component rendered once in the root layout. If your routes carry a prefix (a locale or channel segment), wrap `push` so it adds the prefix:

```javascript
window.__clarityRouter = {
  push: (path) => router.push(withChannelPrefix(path)),
  replace: (path) => router.replace(withChannelPrefix(path)),
}
```

The name `__clarityRouter` is a convention between your weblayer function and your page; the widget itself does not read it.

---

## Part 3 — Example

[`examples/side-panel/`](../examples/side-panel/README.md) shows two of the page-side pieces together, for a Next.js (app router) storefront: product clicks going through your router ([1.3](#13-route-product-clicks-through-your-router), [2.5](#25-expose-your-spa-router)) and search results rendered on your own grid ([1.4](#14-hand-search-results-to-the-page), [2.3](#23-render-widget-search-results-on-your-own-grid)). Bloomreach's side is in `configuration/side-panel.js`, your page's side in `react/`.

---

## Part 4 — Multi-page storefronts

On a storefront where every link is a full page load (server-rendered pages, no client-side router), the browser discards the page on each navigation and the widget starts again on the next one. Parts 1 and 2 still apply; this part covers what is different.

### 4.1 What happens on a page load

- **The conversation is kept.** The widget restores it on the new page.
- **The open state is kept, but the widget starts hidden.** Whether the chat was open is remembered in the browser, and it opens again as soon as something on the new page shows the widget. A trigger weblayer loads the widget hidden and shows it only when the shopper uses the trigger, so with triggers alone the panel stays collapsed after every navigation.
- **The panel is built again.** `<body>` is restructured as described in [2.1](#21-page-layout-checklist-required) (with [`useMargin`](#with-usemargin), `<html>` gets its margin instead), and the panel slides open from width 0, pushing the page content aside. Expect this reflow on every page load while the chat is open.
- **A dragged width is not kept.** The panel opens at `width` from [1.2](#12-panel-options) on each page.

To keep the chat open across pages, show the widget on every page the shopper can reach from the chat. One way is a follow-up weblayer with `directShowWidget: true`: the `follow_up` template loads the widget without any trigger UI, and the flag is what shows it as soon as it has initialized:

```javascript
window.CLARITY_WEBLAYER_CONFIG = {
  ...
  triggerTemplate: 'follow_up',
  directShowWidget: true,
  widget: {
    ...
    getContext: ...,        // this page's context, see 1.5 and 4.2
    getCategoryInfo: ...,
    ui: {
      desktopTemplate: 'ai_mode',
      // the same desktopTemplateOptions, flags and fn as in your other weblayers
    },
  },
}
```

[`directShowWidget: true`](../reference/weblayer-config.md#lifecycle) on any other weblayer of the page has the same effect, and so does `show_badge` from page code. Do not wait for `Clarity:initialized` when `window.CLARITY` already exists: a call made before the widget has initialized is queued and run once it has ([Runtime API](../reference/runtime-api.md)), and the event may already have fired by the time your script runs. Only when the weblayer has not created `window.CLARITY` yet can the event still be ahead of you:

```javascript
const showClarity = () => window.CLARITY.call('show_badge')
if (window.CLARITY) {
  showClarity()
} else {
  window.addEventListener('Clarity:initialized', showClarity, { once: true })
}
```

Whichever you use:

- With the default [`initialState`](../reference/widget-config.md#initial-state), the panel opens by itself whenever the widget is shown to a visitor who has not chatted yet, in each new browser tab (not when `suppressInitialMessage` is set or the home screen shows). After that it reopens only if the shopper left the previous page with the chat open; otherwise it stays collapsed. While collapsed, the widget's badge stays on screen (`position: fixed` at [`ui.position`](../reference/widget-config.md#layout--positioning)) and reopens it; to have the shopper reopen it only from a trigger or a button of your own ([2.2](#22-open-close-and-observe-the-panel-from-page-code-optional)), hide the badge (`clarity-minimized`) with CSS.
- Use the same `desktopTemplate` and `desktopTemplateOptions` in every weblayer that can run on the same page. They all share one widget and one side panel.
- Leave [`PARAM_initialState`](../reference/widget-config.md#initial-state) at its default. `3` (force-minimized) closes the chat on every page load, so the panel would collapse each time the shopper navigates.
- Every weblayer with the side panel restructures the page as in [2.1](#21-page-layout-checklist-required) as soon as the widget loads, chat open or not, for every visitor it runs for. A follow-up weblayer on every page does that site-wide. If visitors who never used the chat should be spared, limit the weblayer's audience, for example to visitors with a [`clarity` event](../reference/analytics-events.md), or set [`useMargin`](#with-usemargin), which changes the page only while the panel is open.

### 4.2 What changes in Parts 1 and 2

| Section | On a multi-page site |
|---|---|
| [1.3](#13-route-product-clicks-through-your-router), [2.5](#25-expose-your-spa-router) | No router bridge. Unset, a product click opens the product page in a new tab on desktop ([`ui.openPdpInNewTab`](../reference/widget-config.md#feature-flags)), and the panel stays open on the current page. To open it in the same tab instead, set `openPdpInNewTab: false`, or set `goToProductPage` to a plain redirect such as `window.location.assign(config.parentProduct.url)`; the panel then comes back on the product page as described in [4.1](#41-what-happens-on-a-page-load). |
| [1.5](#15-page-context), [2.4](#24-expose-live-page-context) | Still recommended: set `getContext` / `getCategoryInfo` reading the page's own data, as in 1.5. The flat fields (`productIds`, `widget.pageType`, …) are read again on each page load and also work, but miss changes made without a page load, such as picking another variant. Either way, set them in every weblayer that can run on the page, the follow-up one included: the widget reads the context of the weblayer that last drove it, which on a page where no trigger is clicked is the follow-up weblayer. |
| [1.6](#16-pdp-awareness-flags) | Works unchanged: the product check runs each time the widget initializes, which is on every page load, as long as the chat is open. |

### 4.3 Search results across a page load

When search results are [handed to the page](#14-hand-search-results-to-the-page), the listener from [2.3](#23-render-widget-search-results-on-your-own-grid) cannot keep the products in memory: loading your results page discards them. Store them in `sessionStorage` instead and navigate with a normal page load, as the first half of [`search-results.js`](../examples/side-panel/plain-js/search-results.js) does.

`sessionStorage` holds about 5 MB per origin in current browsers, shared with everything else your site keeps there, and `setItem` throws once it is full. A product as the widget sends it carries every attribute configured for the persona, so for large result sets store only the fields your product card renders and cap the number of products.

Include this listener on every page, since the shopper can ask from any of them. The event fires once the assistant's answer is complete, so the navigation does not cut off the reply.

Navigate even when storing fails. The chat does not show these results: they were handed to the page, so a shopper left on the current page sees an answer without its products. The results are not lost, though. Each time the widget loads on a page it replays the conversation's search results that are handed to the page, as a `searchedProducts` event with `from_history: true`, and the results page can take them from there.

On the results page, read the stored products back, and fall back to the replay when there are none, as the second half of the same file does.

`renderProducts` stands for your own product card rendering. The replay covers the whole conversation and does not say which answer a batch came from, so the example takes the last batch, which is the latest answer's results when that answer returned a single batch. It is dispatched once, while the widget initializes and before `Clarity:initialized`, and cannot be requested again, so register the listener synchronously when your script starts, not after your own data has loaded. Whether your script runs before the widget initializes depends on your page: with the Engagement snippet inline and your bundle deferred it does, since the replay follows several network round trips after the snippet; if your script can start later than that, a missed replay cannot be recovered. The replay arrives only after the widget has loaded and fetched the conversation, so show a loading state until then, and leave it after a timeout of your own: when neither the stored results nor the replay arrive, the shopper needs a way to ask again, for example an empty grid with a button that opens the chat.

The mapping notes in [2.3](#23-render-widget-search-results-on-your-own-grid) apply here as well.

---

## Part 5 — Alternative: mount into your own container

### 5.1 When to use it

`desktopTemplate: 'ai_mode'` moves **everything** in `<body>` into the other column of its own flex row (with `useMargin`, the margin on `<html>` narrows it the same way). That is what makes it zero-markup, but it also means your site header, nav and footer end up inside that column and are as wide as it is. If the design calls for a full-width header sitting above the panel, a footer outside the split, or a panel confined to one region of the page, mount the widget into a container of your own instead.

### 5.2 What changes and what does not

For the widget's own rendering, `desktopTemplate: 'ai_mode'` behaves like a parent element (the widget mounts into its own panel column), so handing it a container of your own produces the **same widget rendering**: square corners and no drop shadow, filling the container, desktop `ui` config at any viewport width, mini PDP rendered inside the panel rather than beside it, live chat video opened in a popup window unless [`ui.liveChatContainer`](../reference/widget-config.md#feature-flags) is set, and the close button hidden unless [`ui.showCloseWhenInElement`](../reference/widget-config.md#display-toggles) is set.

Everything in Parts 1 to 4 still applies, except:

| Section | With your own container |
|---|---|
| [1.1](#11-turn-on-the-side-panel), [1.2](#12-panel-options) | Replaced by `widget.PARAM_clarityParentElement` (see [5.6](#56-weblayer-config)). `desktopTemplate` and `desktopTemplateOptions` are not set. |
| [1.4](#14-hand-search-results-to-the-page) | `hideSearchResultCarousels` has to be set: unset, search results stay in the chat. |
| [2.1](#21-page-layout-checklist-required) | Does not apply. Nothing is reparented, `window` keeps scrolling, and `position: fixed` elements behave normally. |

What you take on: the page layout, and opening and closing the panel with the chat. [`own-container.html`](../examples/side-panel/plain-js/own-container.html) shows the panel's part of both; the sections below explain its markup, its styles and its script. The built-in panel's drag handle has no counterpart here: resizing is yours to add.

### 5.3 Markup

One element for the widget, next to your page content. The widget fills it completely with its own markup, so anything you place inside it is painted over.

### 5.4 CSS

The styles animate the panel's width between collapsed and open; the page layout around it is yours.

While the chat is minimized the widget renders its badge (`clarity-minimized`), as in the built-in side panel. The badge is `position: fixed` at [`ui.position`](../reference/widget-config.md#layout--positioning), so the collapsed mount does not clip it; hide it with CSS if your page opens the chat only from its own buttons.

### 5.5 JavaScript

The script mirrors the widget's open state onto the panel, from the `ClarityState:widgetState` event.

You can skip it and key the CSS off the widget's own markup instead, since the widget is rendered in the light DOM:

```css
#clarity-mount:has(.clarity-chat-open) { width: 470px }
```

`clarity-chat-open` is a documented modifier on `clarity-resizable-chat-wrapper`, which the widget renders only while the chat is open. See [`styles.md`](../reference/styles.md#clarity-resizable-chat-wrapper). The event is the more stable of the two, so prefer it when you are writing JavaScript anyway.

### 5.6 Weblayer config

Point the widget at your container and drop the side-panel keys. Everything else stays as in [Part 1](#part-1--weblayer-settings); [`configuration/own-container.js`](../examples/side-panel/configuration/own-container.js) is the example's weblayer side.

```javascript
widget: {
  ...
  PARAM_clarityParentElement: '#clarity-mount',

  ui: {
    // no desktopTemplate / desktopTemplateOptions
    showPDPEnterQuestions: true,
    showContextStateChange: true,
    fn: {
      goToProductPage: ...,
      // must be set here: unset, search results only go to the page under desktopTemplate: 'ai_mode'
      hideSearchResultCarousels: ...,
    },
  },
}
```

The container must already be in the DOM when the widget mounts: `PARAM_clarityParentElement` is resolved with `document.querySelector` at mount time, and if it matches nothing the widget falls back to its floating bubble on `document.body`. Render the container as part of your app shell rather than inside a lazily-mounted route.

---

## Known issues and caveats

- **Slow page context on navigation.** After an SPA route change the widget waits up to 3 seconds for `getContext()` to report the new product before giving up on the announce. A `getContext` backed by its own asynchronous fetch can exceed that; publish the id as early as you can (see [2.4](#24-expose-live-page-context)).
- **PDP questions need an existing conversation.** `showPDPEnterQuestions` only acts for shoppers who have sent at least one message. Viewing pages never creates a conversation, so first-time visitors get product questions from the trigger they click, not from this flag.
- **Reflow on every page load of a multi-page site.** The panel is rebuilt and slides open again after each navigation while the chat is open; see [4.1](#41-what-happens-on-a-page-load).

## Reference

- [`weblayer-config.md`](../reference/weblayer-config.md) — every weblayer field, trigger templates and the `widget` block.
- [`widget-config.md`](../reference/widget-config.md) — every `ui` field, including the [side panel](../reference/widget-config.md#desktop-ai-mode-side-panel) and [feature flags](../reference/widget-config.md#feature-flags).
- [Customize components](./03-customize-components.md) — `ui.fn` overrides such as `goToProductPage`.
- [`hooks.md`](../reference/hooks.md) — hook payloads, including `searchedProducts`.
- [`runtime-api.md`](../reference/runtime-api.md) — `window.CLARITY.call` actions.
- [`styles.md`](../reference/styles.md) — DOM ids and classes for custom styling.

---

[← Chapter 4 — Track events](04-track-events.md) · [Chapter 6 — Context-aware pricing →](06-context-aware-pricing.md)
