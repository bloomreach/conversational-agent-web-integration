'use client'
import { useSearchParams } from 'next/navigation'
import { getClarityResults } from './ClarityBridge'

// render in your results route (app/search/page.jsx), inside <Suspense>, which useSearchParams needs
export const SearchResults = () => {
  const resultsKey = useSearchParams().get('clarityResults')
  const results = resultsKey && getClarityResults(resultsKey)

  // Yours: your regular search results.
  if (!results) return <RegularSearchResults />

  return (
    <>
      {/* the shopper clicked "View products" on an earlier answer in the chat */}
      {!results.isLatest && (
        <p>
          Showing earlier results
          {/* the widget hands the latest answer's results over again, as a new Clarity:searchedProducts */}
          <button onClick={() => window.CLARITY?.call('show_latest_search_results')}>Back to latest</button>
        </p>
      )}
      {/* Yours: your product grid. Each product has id, title, url, image, price and originalPrice. */}
      <ProductGrid products={results.products} />
    </>
  )
}
