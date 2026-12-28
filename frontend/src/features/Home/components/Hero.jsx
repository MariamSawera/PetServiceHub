import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function Hero() {
  return (
    <section className="relative overflow-hidden px-6 pt-6 md:px-12">
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-2">
        <div className="relative z-10">
          <h1 className="text-4xl font-extrabold leading-tight text-slate-900 sm:text-5xl">
            Smart care
            <br />
            <span className="text-[var(--theme-primary)]">for your pets</span>
          </h1>
          <p className="mt-5 max-w-md text-slate-500">
            Explore likely breed matches and personalized care ideas with the
            AI Breed Analyzer preview.
          </p>

          <Link to="/breed-analyzer" className="mt-8 inline-flex items-center gap-2 rounded-full bg-[var(--theme-primary)] px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--theme-primary-hover)]">
            <Sparkles size={17} /> Explore the AI Breed Analyzer <ArrowRight size={16} />
          </Link>
          <p className="mt-3 text-xs font-medium text-slate-400">Photo-based breed insights and care tips · Preview</p>
        </div>

        <div className="relative flex justify-center md:justify-end">
          <img
            src="/images/hero-dog-cat.png"
            alt="A golden retriever and a tabby cat sitting together"
            className="relative z-10 h-auto w-full max-w-[420px] rounded-[2rem] object-contain sm:max-w-[480px] md:max-w-[520px]"
          />
        </div>
      </div>
    </section>
  );
}
