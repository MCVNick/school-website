import { Link } from "react-router-dom";
import {
  GITHUB_URL,
  GOOGLE_VOICE_DISPLAY,
  LINKEDIN_URL,
  SCHOOL_NAME,
  SCHOOL_URL,
  WORK_EMAIL,
} from "../lib/content";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-grid">
        <div>
          <h2>Mr. McQueen's Class</h2>
          <p>
            6th grade at{" "}
            <a href={SCHOOL_URL} target="_blank" rel="noreferrer">
              {SCHOOL_NAME}
            </a>
          </p>
        </div>
        <div>
          <h2>Quick links</h2>
          <ul>
            <li>
              <Link to="/">Home</Link>
            </li>
            <li>
              <Link to="/resources">Resources</Link>
            </li>
            <li>
              <Link to="/about">About</Link>
            </li>
            <li>
              <Link to="/contact">Contact</Link>
            </li>
          </ul>
        </div>
        <div>
          <h2>Contact</h2>
          <p>
            <a href={`mailto:${WORK_EMAIL}`}>{WORK_EMAIL}</a>
          </p>
          <p>Google Voice: {GOOGLE_VOICE_DISPLAY}</p>
          <p className="footer-social">
            <a href={GITHUB_URL} target="_blank" rel="noreferrer">
              GitHub
            </a>
            <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </p>
        </div>
      </div>
      <p className="footer-bottom">
        © {new Date().getFullYear()} Mr. McQueen's Class. All rights reserved.
      </p>
    </footer>
  );
}
