'use client'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

// Note: kept in memory only, so a reload of the results page finds nothing; store them if you need that
let clarityResults = { key: null, products: [], isLatest: true }

export const getClarityResults = (key) => (clarityResults.key === key ? clarityResults : null)

// render once in the root layout
export const ClarityBridge = () => {
  const router = useRouter()

  useEffect(() => {
    // 1. read by the goToProductPage setting, see ../configuration/side-panel.js
    window.__clarityRouter = router

    // 2. the search results the widget hands to the page
    const onSearchedProducts = (event) => {
      // from_history: the widget replaying an earlier answer while it loads; do not navigate for it
      if (event.detail.from_history) return
      const ids = event.detail.products_data.map((batch) => batch.results_id)
      // the batch ids are the key: a new answer gets a new URL and renders, and the URL says which
      // results the page shows, which is what the isShowingSearchResults setting reads
      const products = event.detail.products_data.flatMap((batch) => batch.data)
      clarityResults = {
        key: ids.join(','),
        // one product can be in several batches: keep it once, in its first place
        products: [...new Map(products.map((product) => [product.id, product])).values()],
        isLatest: ids.every((id) => event.detail.latest_results_ids.includes(id)),
      }
      // Note: /search stands for your results route
      router.push(`/search?clarityResults=${encodeURIComponent(clarityResults.key)}`)
    }
    window.addEventListener('Clarity:searchedProducts', onSearchedProducts)

    return () => {
      window.removeEventListener('Clarity:searchedProducts', onSearchedProducts)
      delete window.__clarityRouter
    }
  }, [router])

  return null
}
