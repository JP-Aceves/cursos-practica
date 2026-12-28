import { Filtro } from './filtro'

export default function LibrosLayout({ children }: LayoutProps<'/libros'>) {
  return (
    <section className="p-4">
      <Filtro />
      {children}
    </section>
  )
}
