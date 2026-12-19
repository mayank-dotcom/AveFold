import PortfolioHero from "@/components/PortfolioHero";
import { portfolioProfile } from "@/data/profile";

export default function HomePage() {
  return (
    <main>
      <PortfolioHero profile={portfolioProfile} />
    </main>
  );
}
