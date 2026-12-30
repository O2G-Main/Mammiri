/** Warna status bar HP. Nilainya sama dengan --app-bg dan --hero-top di styles/base.css. */
export function StatusBarColor({ green = false }: { green?: boolean }) {
  return <meta name="theme-color" content={green ? '#12492d' : '#f6f6f6'} />
}
