'use client'
import { useEffect, useRef } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from '../lib/store'
import { hydrateCart } from '../lib/features/cart/cartSlice'
import { setProduct } from '../lib/features/product/productSlice'

export default function StoreProvider({ children }) {
  const storeRef = useRef(undefined)
  if (!storeRef.current) {
    storeRef.current = makeStore()
  }

  useEffect(() => {
    const store = storeRef.current
    if (!store) return

    let hydrated = false

    const init = async () => {
      // 1. Hydrate cart from localStorage or MySQL /api/cart
      try {
        const savedCart = JSON.parse(localStorage.getItem('gocart_cart') || 'null')
        if (savedCart && typeof savedCart === 'object') {
          store.dispatch(hydrateCart(savedCart))
        }
      } catch {
        // ignore
      }

      try {
        const user = JSON.parse(localStorage.getItem('gocart_user') || 'null')
        if (user?.id) {
          const res = await fetch(`/api/cart?userId=${encodeURIComponent(user.id)}`)
          if (res.ok) {
            const data = await res.json()
            if (data?.cartItems && Object.keys(data.cartItems).length > 0) {
              store.dispatch(hydrateCart(data.cartItems))
            }
          }
        }
      } catch {
        // ignore if DB not connected yet
      }

      // 2. Hydrate products from MySQL /api/products if available
      try {
        const res = await fetch('/api/products')
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data?.products) && data.products.length > 0) {
            store.dispatch(setProduct(data.products))
          }
        }
      } catch {
        // fallback to productDummyData
      }

      hydrated = true
    }

    init()

    let prevCartJson = ''
    const unsubscribe = store.subscribe(() => {
      if (!hydrated) return
      const { cartItems } = store.getState().cart
      const json = JSON.stringify(cartItems)
      if (json === prevCartJson) return
      prevCartJson = json

      try {
        localStorage.setItem('gocart_cart', json)
      } catch {
        // ignore
      }

      try {
        const user = JSON.parse(localStorage.getItem('gocart_user') || 'null')
        if (user?.id) {
          fetch('/api/cart', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ userId: user.id, cartItems }),
          }).catch(() => {})
        }
      } catch {
        // ignore
      }
    })

    return () => unsubscribe()
  }, [])

  return <Provider store={storeRef.current}>{children}</Provider>
}
