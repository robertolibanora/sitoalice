import { Link } from "react-router-dom";
import { SplitText } from "../components/fx";

export default function NotFound() {
  return (
    <section className="page-top notfound">
      <div className="container">
        <p className="eyebrow"><span className="dot" />Errore 404</p>
        <SplitText as="h1" text="Qui è già tutto *sgomberato.*" />
        <p className="lead-dark">La pagina che cerchi non esiste o è stata spostata.</p>
        <Link to="/" className="btn btn-red">Torna alla home →</Link>
      </div>
    </section>
  );
}
