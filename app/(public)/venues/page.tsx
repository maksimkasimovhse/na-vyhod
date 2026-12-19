import { catalogSchema } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";
import shared from "../../shared.module.css";
import styles from "../catalog.module.css";

export const dynamic = "force-dynamic";

export default async function VenuesPage() {
  const venues = await fetchRecord("venues", catalogSchema.shape.venues);
  return <section className={styles.innerPage}>
    <h1 className={styles.directoryTitle}>Площадки<span>.</span></h1>
    {venues?.length ? <div className={styles.directoryGrid}>
      {venues.map((venue) => <article id={`venue-${venue.id}`} key={venue.id}>
        <h2>{venue.name}</h2><p className={styles.address}>{venue.address}</p><p>{venue.description}</p>
      </article>)}
    </div> : <p className={shared.notice}>Площадок пока нет.</p>}
  </section>;
}
