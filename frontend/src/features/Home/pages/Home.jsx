import Hero from "../components/Hero";
import QuickActions from "../components/QuickActions";
import NearbyClinics from "../components/NearbyClinics";
import TopRatedVets from "../components/TopRatedVets";
import BreedAnalyzerCtaBanner from "../components/BreedAnalyzerCtaBanner";
import TrustBar from "../components/TrustBar";

export default function Home() {
  return (
    <main>
      <Hero />
      <QuickActions />
      <div className="mx-auto grid w-full max-w-[1400px] items-stretch lg:grid-cols-[minmax(0,3fr)_minmax(250px,1fr)]">
        <NearbyClinics />
        <TopRatedVets />
      </div>
      <BreedAnalyzerCtaBanner />
      <TrustBar />
    </main>
  );
}
