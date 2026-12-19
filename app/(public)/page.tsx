import { categories, categorySchema, catalogSchema, eventDate } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";
import shared from "../shared.module.css";
import styles from "./catalog.module.css";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: {
  searchParams: Promise<{ category?: string | string[] }>;
}) {
  const [events, params] = await Promise.all([fetchRecord("events", catalogSchema.shape.events), searchParams]);
  const catalog = events ?? [];
  const active = categorySchema.safeParse(params.category).data;
  const visible = catalog.filter((event) => !active || event.category === active);
  const featured = catalog[0];

  return <>
    <section className={styles.intro} aria-labelledby="main-title">
      <div>
        <p className={styles.location}><span aria-hidden="true" /> Нижний Новгород</p>
        <h1 id="main-title">Городская<br />афиша<span>.</span></h1>
        <p className={styles.introCopy}>Концерты, выставки и кино.<br />Выбирайте, куда пойти в Нижнем.</p>
      </div>
      {featured && <a className={`${styles.feature} ${styles[featured.category]}`} href={`/events/${featured.id}`}>
        <span className={styles.featureLabel}>{categories[featured.category]}</span>
        <div className={styles.featureCaption}>
          <div><p>{eventDate(featured.startsAt)}</p><h2>{featured.title}</h2></div>
          <span className={styles.roundArrow} aria-hidden="true">↗</span>
        </div>
      </a>}
    </section>

    <section id="events" className={styles.eventsSection} aria-labelledby="events-title">
      <div className={styles.sectionHeading}>
        <h2 id="events-title">События</h2>
        <nav className={shared.filters} aria-label="Категории событий">
          <a href="/#events" aria-current={!active ? "true" : undefined}>Все</a>
          {Object.entries(categories).map(([key, title]) =>
            <a key={key} href={`/?category=${key}#events`} aria-current={active === key ? "true" : undefined}>{title}</a>
          )}
        </nav>
      </div>
      {visible.length ? <div className={styles.eventGrid}>
        {visible.map((event) => <a className={styles.eventCard} href={`/events/${event.id}`} key={event.id}>
          <div className={`${styles.cardImage} ${styles[event.category]}`}><span>{categories[event.category]}</span></div>
          <div className={styles.eventBody}>
            <time dateTime={event.startsAt}>{eventDate(event.startsAt)}</time>
            <h3>{event.title}</h3>
            <p>{event.venue.name}</p>
            <span className={styles.cardArrow} aria-hidden="true">↗</span>
          </div>
        </a>)}
      </div> : <p className={shared.notice}>{active ? "В этой категории пока нет событий." : "В афише пока нет событий."}</p>}
    </section>
  </>;
}
