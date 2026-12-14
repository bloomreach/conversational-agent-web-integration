[← Back to Chapter 9 — UX readiness checklist](09-ux-readiness-checklist.md)

# 10. Mobile AI Mode

Mobile AI Mode is a full-screen conversational search for phones. The shopper describes what they're looking for,
gets product grids and answers, opens a quick view of a product and asks about it, all on one screen. It is a
separate widget from the chat widget the other chapters describe, selected with
[`widgetTemplate: 'ai_mode'`](../reference/weblayer-config.md#widgettemplate).

Not to be confused with the [side panel](05-side-panel.md) (`desktopTemplate: 'ai_mode'`), which is a desktop layout
of the chat widget.

## 1. How it is set up

Mobile AI Mode lives on a page of its own:

1. You create a page on your site for it, for example `https://www.example.com/ai-mode`.
2. Bloomreach sets up a tag and a weblayer that load AI Mode on that page
   ([who changes the weblayer](./README.md#how-the-widget-reaches-your-page)). The tag loads it on mobile devices
   only. Before launch only testers see it, under the tester name `clarity-aimode-test`: Bloomreach adds that name to
   the Clarity Testers of the Global Tag, and you open the page with `?clarity-aimode-test=true`
   ([tester mode](09-ux-readiness-checklist.md#before-you-test-build-the-site-inventory)).
3. Your other pages link to it, for example from a button next to your search bar.

AI Mode covers the whole screen, so the page itself needs no markup of its own. Keep other Conversational Agent
weblayers off this page: only [one widget template](../reference/weblayer-config.md#widgettemplate) runs per page.

### Link to the page

Show the links on mobile only, since AI Mode doesn't load on desktop. Open the page with a full page load (a plain
link, not a client-side route change of your single-page app), so the Engagement SDK runs the tag on it.

### Leave the page

AI Mode has a close button in its top-right corner. It acts as the browser's back button, so the shopper returns to
the page they came from. When there is no previous page on your site to go back to (the shopper arrived from a search
engine or an ad, or opened AI Mode in a new tab), it goes to
[`ui.backDefaultURL`](../reference/widget-config.md#ai-mode-fields), your home page by default. Some older browsers
always go there.

## 2. Optional: show it inside a container

By default AI Mode covers the screen. To keep part of your page visible, such as your site header, give the page a
container element and ask Bloomreach to add its selector to the weblayer:

```js
const weblayerConfig = {
  widgetTemplate: 'ai_mode',
  widget: {
    PARAM_clarityParentElement: '#ai-mode-container',
  },
}
```

AI Mode then fills the container instead of the screen. Give the container a height, for example the height of the
viewport minus your header:

```css
#ai-mode-container {
  height: calc(100dvh - 64px);
}
```

The close button still leaves the page, as described in [Leave the page](#leave-the-page).

## 3. Configure it

The weblayer sets the heading, subtitle and suggestions of the welcome screen. Bloomreach can add any other of the
[AI Mode fields](../reference/widget-config.md#ai-mode-fields) to it, such as the input placeholders.

AI Mode reads the same `window.CLARITY_CONFIG` as the chat widget, but only some of its fields. The rest are ignored:

- **Configuration:** [which template honors which field](../reference/widget-config.md#which-template-honors-which-field).
- **Your own functions:** only `fn.getProductImageUrl`, `fn.getProductPrices` and `fn.getLinkOptions`
  ([Customize components](03-customize-components.md)). There are no component overrides.
- **Hooks and browser events:** a subset, listed in [Clarity Hooks](../reference/hooks.md#clarity-hooks).
- **`window.CLARITY` actions:** a subset, listed in
  [which widget template handles the call](../reference/runtime-api.md#which-widget-template-handles-the-call).

---

[← Chapter 9 — UX readiness checklist](09-ux-readiness-checklist.md) · [Chapter 11 — Customer service hand-over to Salesforce →](11-customer-service-salesforce.md)
