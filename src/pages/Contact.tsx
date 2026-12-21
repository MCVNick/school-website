import me from "../assets/me.webp";
import {
  GITHUB_URL,
  GOOGLE_VOICE_DISPLAY,
  GOOGLE_VOICE_TEL,
  LINKEDIN_URL,
  SCHOOL_NAME,
  SCHOOL_URL,
  WORK_EMAIL,
} from "../lib/content";

export default function Contact() {
  return (
    <div className="page contact-page">
      <section className="page-hero">
        <p className="eyebrow">Families and students</p>
        <h1>Contact</h1>
        <p>
          The fastest way for parents to reach Mr. McQueen is his school email.
        </p>
      </section>

      <div className="contact-grid">
        <aside className="card contact-photo">
          <img src={me} alt="Nick McQueen in a suit." />
          <h2>Nick McQueen</h2>
          <p>6th Grade Teacher</p>
          <p>
            <a href={SCHOOL_URL} target="_blank" rel="noreferrer">
              {SCHOOL_NAME}
            </a>
          </p>
        </aside>

        <section className="card contact-details">
          <h2>Primary contact</h2>
          <a className="email-highlight" href={`mailto:${WORK_EMAIL}`}>
            {WORK_EMAIL}
          </a>
          <p>
            Please use this Alpine District email for classroom questions,
            absences, and family communication.
          </p>

          <h3>Other ways to reach me</h3>
          <p>
            Parents can also message me on <strong>TalkingPoints</strong> or
            contact me through my <strong>Google Voice</strong> number:
          </p>
          <p className="voice-number">
            Google Voice:{" "}
            <a href={`tel:${GOOGLE_VOICE_TEL}`}>{GOOGLE_VOICE_DISPLAY}</a>
          </p>

          <h3>School</h3>
          <p>
            <a href={SCHOOL_URL} target="_blank" rel="noreferrer">
              {SCHOOL_URL}
            </a>
          </p>

          <h3>Online</h3>
          <p className="footer-social">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </p>
        </section>
      </div>
    </div>
  );
}
