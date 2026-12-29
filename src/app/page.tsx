import { ExperienceProvider } from "@/components/PortfolioExperience";
import { OpeningSequence } from "@/components/OpeningSequence";

export default function HomePage() {
  return (
    <ExperienceProvider>
      <OpeningSequence />
    </ExperienceProvider>
  );
}
