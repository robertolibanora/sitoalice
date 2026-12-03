import { Link } from "react-router-dom";
import { FacebookIcon, Icon, InstagramIcon, WhatsAppIcon } from "./icons";
import { SOCIAL, WHATSAPP_URL } from "../lib/contacts";

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <p className="footer-name">
          <Icon name="pin" size={22} /> Delta Solar Glass – Sgomberi Professionali
        </p>
        <nav className="footer-links" aria-label="Piè di pagina">
          <Link to="/#servizi">Servizi</Link>
          <Link to="/#galleria">Galleria</Link>
          <Link to="/negozio">Negozio</Link>
          <Link to="/#contatti">Contatti</Link>
        </nav>
        <div className="footer-social">
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            Contattaci anche su WhatsApp <WhatsAppIcon size={20} />
          </a>
          {SOCIAL.facebook && (
            <a href={SOCIAL.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook"><FacebookIcon /></a>
          )}
          {SOCIAL.instagram && (
            <a href={SOCIAL.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram"><InstagramIcon /></a>
          )}
        </div>
      </div>
      <div className="container footer-bottom">
        <p>© {new Date().getFullYear()} Delta Solar Glass. Tutti i diritti riservati.</p>
      </div>
    </footer>
  );
}
