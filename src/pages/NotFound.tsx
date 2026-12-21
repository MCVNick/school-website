import { Link } from "react-router-dom";
import background from "../assets/404.webp";

export default function NotFound() {
  return (
    <section
      className="not-found"
      style={{ backgroundImage: `url(${background})` }}
    >
      <div className="card">
        <h1>404 - Not Found</h1>
        <p>This page is lost at sea.</p>
        <p>Maybe one day it'll wash up.</p>
        <Link className="button" to="/">
          Back to class home
        </Link>
      </div>
    </section>
  );
}
