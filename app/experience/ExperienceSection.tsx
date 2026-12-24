import ExperienceGallery from "../components/ExperienceGallery";
import SiteHeader from "../components/SiteHeader";
import styles from "../components/ExperienceGallery.module.css";

/** EXPERIENCE: the shared header over the staggered creator wall. */
export default function ExperienceSection() {
  return (
    <main id="technology" className={styles.page}>
      <SiteHeader active="technology" />
      <ExperienceGallery />
    </main>
  );
}
