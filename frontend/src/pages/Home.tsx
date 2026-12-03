import { MoverLane } from "../components/fx";
import { Hero } from "../sections/Hero";
import { Services } from "../sections/Services";
import { Why } from "../sections/Why";
import { Gallery } from "../sections/Gallery";
import { Contact } from "../sections/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <Services />
      <Why />
      <Gallery />
      <MoverLane />
      <Contact />
    </>
  );
}
