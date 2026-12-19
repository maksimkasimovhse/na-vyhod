import { catalogSchema } from "@/lib/catalog";
import { fetchRecord } from "@/lib/public-api";
import shared from "../../shared.module.css";
import styles from "../catalog.module.css";

export const dynamic = "force-dynamic";

export default async function OrganizersPage() {
  const organizers = await fetchRecord("organizers", catalogSchema.shape.organizers);
  return <section className={styles.innerPage}>
    <h1 className={styles.directoryTitle}>Организаторы<span>.</span></h1>
    {organizers?.length ? <div className={styles.directoryGrid}>
      {organizers.map((organizer) => <article id={`organizer-${organizer.id}`} key={organizer.id}>
        <h2>{organizer.name}</h2><p>{organizer.description}</p>
      </article>)}
    </div> : <p className={shared.notice}>Организаторов пока нет.</p>}
  </section>;
}
