// For a storefront where every navigation is a page load. Include it on every page.
// Yours, not defined here: renderProducts(products), your results grid, and
// renderEarlierResultsNotice(), your "Showing earlier results" note with a "Back to latest" button that calls
// window.CLARITY.call('show_latest_search_results').

// The products of the batches in order; one product can be in several batches, so keep it once, in its first place.
const toProducts = (batches) =>
  [...new Map(batches.flatMap((batch) => batch.data).map((product) => [product.id, product])).values()]

// 1. Every page: keep the search results the widget hands to the page, then open your results page.
window.addEventListener('Clarity:searchedProducts', (event) => {
  // from_history: the widget replaying earlier answers while it loads, handled in 2.
  if (event.detail.from_history) return

  const ids = event.detail.products_data.map((batch) => batch.results_id)
  // Note: stores the products as the widget sends them, with every attribute; sessionStorage holds about 5 MB,
  // so for large result sets keep only the fields your grid renders
  const results = {
    key: ids.join(','),
    products: toProducts(event.detail.products_data),
    isLatest: ids.every((id) => event.detail.latest_results_ids.includes(id)),
  }
  try {
    sessionStorage.setItem('clarityResults', JSON.stringify(results))
  } catch {
    // storage full: navigate anyway, the results page falls back to the replay
    sessionStorage.removeItem('clarityResults')
  }
  // the batch ids in the URL say which results the page shows, which is what the isShowingSearchResults setting reads
  window.location.assign(`/search?clarityResults=${encodeURIComponent(results.key)}`)
})

// 2. Your results page: render the stored products, or the widget's replay when there are none.
const resultsKey = new URLSearchParams(window.location.search).get('clarityResults')
if (resultsKey) {
  const stored = JSON.parse(sessionStorage.getItem('clarityResults') ?? 'null')
  if (stored?.key === resultsKey) {
    renderProducts(stored.products)
    if (!stored.isLatest) renderEarlierResultsNotice()
  } else {
    // dispatched once, while the widget loads: this listener has to be registered before that
    // Note: if no replay comes, leave your loading state after a timeout of your own
    window.addEventListener('Clarity:searchedProducts', (event) => {
      if (!event.detail.from_history) return
      const ids = resultsKey.split(',')
      renderProducts(toProducts(event.detail.products_data.filter((batch) => ids.includes(batch.results_id))))
      if (!ids.every((id) => event.detail.latest_results_ids.includes(id))) renderEarlierResultsNotice()
    })
  }
}
