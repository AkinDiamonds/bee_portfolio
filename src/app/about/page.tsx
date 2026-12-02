import Link from "next/link";
import Navbar from "@/components/nav/Navbar";
import { getSiteProfile } from "@/lib/firestore";
import { PERSON_ID, PROFILE_DESCRIPTION, PROFILE_TITLE, publicPageMetadata, serializeJsonLd, siteUrl } from "@/lib/site-metadata";
import styles from "../blog/BlogPage.module.css";

export const metadata = publicPageMetadata("/about", "About", PROFILE_DESCRIPTION);

export default async function AboutPage() {
  const profile = await getSiteProfile();
  const github = profile?.githubUrl || "https://github.com/AkinDiamonds";
  const linkedin = profile?.linkedinUrl || "https://linkedin.com/in/simeon-akinrinola";
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    url: siteUrl("/about"),
    mainEntity: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: profile?.heroName || "Simeon Akinrinola",
      jobTitle: "Software Engineer",
      description: PROFILE_DESCRIPTION,
      sameAs: [github, linkedin],
      url: siteUrl("/about"),
    },
  };

  return (
    <div className={styles.page}>
      <Navbar profile={profile} />
      <main className={styles.main}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />
        <h1 className={styles.articleTitle}>{PROFILE_TITLE}</h1>
        <div className={styles.content}>
          <p>I’m a full-stack developer working across frontend, backend, and AI engineering. My portfolio covers the products I’ve built and the engineering decisions behind them.</p>
          <h2>Work and writing</h2>
          <ul>
            <li><Link href="/#projects">Explore project case studies</Link></li>
            <li><Link href="/blog">Read my engineering articles</Link></li>
            <li><a href={github}>See my code on GitHub</a></li>
            <li><a href={linkedin}>Connect with me on LinkedIn</a></li>
          </ul>
        </div>
      </main>
    </div>
  );
}
