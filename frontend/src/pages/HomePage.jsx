import Hero from "../components/home/Hero";
import Information from "../components/home/Information";
import Contact from "../components/home/Contact";
import FeaturedPlans from "../components/home/FeaturedPlans";
import Tutorial from "../components/home/Tutorial";
export default function HomePage() {
  return (
    <main>
      <Hero />
      <Information />
      <FeaturedPlans />
      <Contact />
      <Tutorial />
    </main>
  );
}
