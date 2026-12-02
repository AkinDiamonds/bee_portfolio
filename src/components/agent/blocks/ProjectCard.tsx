import Link from "next/link";
import { caseStudyPath, type ChatProject } from "../chatBlocks";
import styles from "./ChatBlocks.module.css";

export function ProjectCard({ project, demoUnavailable }: { project: ChatProject; demoUnavailable: boolean }) {
  return (
    <article className={styles.block} aria-label={project.title}>
      <p className={styles.title}><strong>{project.title}</strong></p>
      {project.summary && <p className={styles.copy}>{project.summary}</p>}
      {demoUnavailable && <p className={styles.note}>No demo video is listed for this project.</p>}
      <Link className={styles.link} href={caseStudyPath(project.slug)}>
        View case study<span className={styles.visuallyHidden}> for {project.title}</span>
      </Link>
    </article>
  );
}
