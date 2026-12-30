// Nilainya sama dengan --app-bg dan --hero-top di styles/base.css, dan puncak .map-shade di styles/farm-map.css.
const colors = { light: '#f6f6f6', green: '#12492d', night: '#05130c' }

/** Warna status bar HP, mengikuti latar di bawahnya. */
export function StatusBarColor({ tone = 'light' }: { tone?: keyof typeof colors }) {
  return <meta name="theme-color" content={colors[tone]} />
}
