import type { ChatBlock } from "../chatBlocks";
import { DemoVideo } from "./DemoVideo";
import { ProjectCard } from "./ProjectCard";
import styles from "./ChatBlocks.module.css";

export function ChatBlocks({ blocks }: { blocks: ChatBlock[] }) {
  return (
    <div className={styles.blocks}>
      {blocks.map((block) => block.kind === "project" ? (
        <ProjectCard key={`project:${block.project.slug}`} {...block} />
      ) : (
        <DemoVideo key={`demo:${block.project.slug}`} {...block} />
      ))}
    </div>
  );
}
