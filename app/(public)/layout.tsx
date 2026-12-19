import type { ReactNode } from "react";
import shared from "../shared.module.css";
import styles from "./layout.module.css";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return <>
    <header className={styles.siteHeader}>
      <div className={`${shared.header} ${styles.wrap} ${styles.headerInner}`}>
        <a className={shared.brand} href="/">НА ВЫХОД<span>↗</span></a>
        <nav className={styles.siteNav} aria-label="Основная навигация">
          <a href="/#events">События</a>
          <a href="/venues">Площадки</a>
          <a href="/organizers">Организаторы</a>
        </nav>
        <a className={shared.editorLink} href="/editor">Бэкофис <span aria-hidden="true">↗</span></a>
      </div>
    </header>
    <main className={`${styles.wrap} ${styles.publicMain}`}>{children}</main>
    <footer className={`${styles.wrap} ${styles.siteFooter}`}><a className={shared.brand} href="/">НА ВЫХОД<span>↗</span></a><span>Афиша Нижнего Новгорода</span></footer>
  </>;
}
