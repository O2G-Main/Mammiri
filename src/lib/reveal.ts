/** Jalankan sekali begitu elemen terlihat di atas bottom bar. Mengembalikan pembatalnya. */
export function whenVisible(element: Element, run: () => void) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return
      observer.disconnect()
      run()
    },
    { rootMargin: '0px 0px -80px' },
  )
  observer.observe(element)
  return () => observer.disconnect()
}

/** Pasang sebagai `ref` di elemen berkelas `reveal`: elemennya muncul saat pertama terlihat. */
export const reveal = (element: Element | null) => whenVisible(element!, () => element!.setAttribute('data-seen', ''))

/** Pengguna meminta gerakan dikurangi di pengaturan HP. */
export const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches
