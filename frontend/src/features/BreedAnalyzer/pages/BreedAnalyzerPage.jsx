import { createElement, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  CircleHelp,
  Dog,
  FileImage,
  Heart,
  ImagePlus,
  Leaf,
  Lightbulb,
  PawPrint,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Upload,
  WandSparkles,
} from 'lucide-react';
import { Link } from 'react-router-dom';

const ACCEPTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_SIZE = 8 * 1024 * 1024;

const SAMPLE_PREDICTIONS = [
  { breed: 'Golden Retriever', confidence: 78 },
  { breed: 'Labrador Retriever', confidence: 14 },
  { breed: 'Flat-Coated Retriever', confidence: 8 },
];

const SAMPLE_TIPS = [
  {
    title: 'Make movement part of the day',
    category: 'Activity',
    text: 'Mix walks with sniffing games and play. Adjust activity to your pet’s age, fitness, and comfort.',
    icon: PawPrint,
    tone: 'teal',
  },
  {
    title: 'Keep coat care consistent',
    category: 'Grooming',
    text: 'A regular brushing routine can help manage shedding and gives you a chance to notice coat or skin changes.',
    icon: Sparkles,
    tone: 'violet',
  },
  {
    title: 'Personalize meals to your pet',
    category: 'Nutrition',
    text: 'Choose a complete food suited to their life stage. Ask your veterinarian about portions and any diet changes.',
    icon: Leaf,
    tone: 'amber',
  },
];

export default function BreedAnalyzerPage() {
  const [photo, setPhoto] = useState(null);
  const [species, setSpecies] = useState('Dog');
  const [lifeStage, setLifeStage] = useState('Adult');
  const [photoError, setPhotoError] = useState('');
  const [showExample, setShowExample] = useState(false);
  const photoRef = useRef(null);
  const resultsRef = useRef(null);

  useEffect(() => () => {
    if (photoRef.current?.url) URL.revokeObjectURL(photoRef.current.url);
  }, []);

  const selectPhoto = (file) => {
    if (!file) return;
    if (!ACCEPTED_IMAGE_TYPES.has(file.type)) {
      setPhotoError('Choose a JPG, PNG, or WEBP image.');
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setPhotoError('Choose an image smaller than 8 MB.');
      return;
    }

    if (photoRef.current?.url) URL.revokeObjectURL(photoRef.current.url);
    const nextPhoto = { file, url: URL.createObjectURL(file) };
    photoRef.current = nextPhoto;
    setPhoto(nextPhoto);
    setPhotoError('');
    setShowExample(false);
  };

  const handleFileChange = (event) => {
    selectPhoto(event.target.files?.[0]);
    event.target.value = '';
  };

  const showSampleResults = () => {
    setShowExample(true);
    window.setTimeout(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 0);
  };

  return (
    <main className="min-h-screen bg-[var(--theme-bg)] px-5 pb-16 pt-8 md:px-10 md:pt-12">
      <div className="mx-auto max-w-7xl">
        <header className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-700 via-teal-600 to-cyan-600 px-6 py-9 text-white shadow-xl shadow-teal-900/10 sm:px-10 sm:py-12">
          <div className="pointer-events-none absolute -right-10 -top-20 h-72 w-72 rounded-full border-[36px] border-white/10" />
          <div className="pointer-events-none absolute -bottom-28 right-40 h-64 w-64 rounded-full bg-cyan-300/10 blur-2xl" />
          <div className="relative max-w-3xl">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.14em]">
              <Sparkles size={14} /> AI Breed Analyzer <span className="rounded-full bg-amber-300 px-2 py-0.5 text-[10px] tracking-wide text-amber-950">PREVIEW</span>
            </p>
            <h1 className="mt-5 max-w-2xl text-3xl font-black leading-tight tracking-tight sm:text-5xl">
              Every pet has a story. Start with a photo.
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-6 text-teal-50 sm:text-base sm:leading-7">
              Explore likely breed matches and practical care ideas tailored to your pet’s profile. Breed results are estimates, not a diagnosis.
            </p>
            <div className="mt-6 flex flex-wrap gap-3 text-xs font-semibold text-white/90">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><ShieldCheck size={15} /> Your photo stays on this device in this preview</span>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-2"><CircleHelp size={15} /> AI analysis is coming soon</span>
            </div>
          </div>
        </header>

        <div className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(330px,0.82fr)_minmax(0,1.5fr)]">
          <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><Camera size={19} /></span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-teal-700">Step 1</p>
                <h2 className="mt-1 text-xl font-extrabold text-slate-900">Add a pet photo</h2>
                <p className="mt-1 text-sm leading-5 text-slate-500">A clear, well-lit photo works best.</p>
              </div>
            </div>

            <label
              htmlFor="breed-analyzer-photo"
              className={`mt-6 flex min-h-64 cursor-pointer flex-col items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed text-center transition ${photo ? 'border-teal-200 bg-slate-50' : 'border-teal-200 bg-teal-50/60 hover:border-teal-400 hover:bg-teal-50'}`}
            >
              {photo ? (
                <div className="relative h-64 w-full">
                  <img src={photo.url} alt="Selected pet preview" className="h-full w-full object-cover" />
                  <span className="absolute bottom-3 left-3 inline-flex items-center gap-2 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-semibold text-white"><RotateCcw size={13} /> Change photo</span>
                </div>
              ) : (
                <div className="px-6 py-10">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm"><ImagePlus size={25} /></span>
                  <p className="mt-4 text-sm font-bold text-slate-800">Choose a photo to preview</p>
                  <p className="mt-1 text-xs text-slate-500">JPG, PNG, or WEBP · up to 8 MB</p>
                  <span className="mt-4 inline-flex items-center gap-2 rounded-full border border-teal-100 bg-white px-4 py-2 text-xs font-bold text-teal-700"><Upload size={14} /> Browse files</span>
                </div>
              )}
              <input
                id="breed-analyzer-photo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>

            {photo && (
              <p className="mt-2 flex items-center gap-2 truncate text-xs text-slate-500">
                <FileImage size={14} className="shrink-0 text-teal-700" />
                <span className="truncate">{photo.file.name}</span>
                <span className="shrink-0">{(photo.file.size / (1024 * 1024)).toFixed(1)} MB</span>
              </p>
            )}
            {photoError && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{photoError}</p>}

            <div className="mt-7 border-t border-slate-100 pt-6">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-50 text-violet-700"><Heart size={16} /></span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-violet-700">Step 2</p>
                  <h3 className="text-base font-bold text-slate-900">Personalize care ideas</h3>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="text-xs font-semibold text-slate-600">
                  Pet type
                  <select value={species} onChange={(event) => setSpecies(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100">
                    <option>Dog</option>
                    <option>Cat</option>
                  </select>
                </label>
                <label className="text-xs font-semibold text-slate-600">
                  Life stage
                  <select value={lifeStage} onChange={(event) => setLifeStage(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100">
                    <option>Puppy / kitten</option>
                    <option>Adult</option>
                    <option>Senior</option>
                  </select>
                </label>
              </div>
            </div>

            <button type="button" onClick={showSampleResults} className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-teal-800 focus:outline-none focus:ring-4 focus:ring-teal-100">
              <WandSparkles size={17} /> View sample results <ArrowRight size={16} />
            </button>
            <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">
              Demo only: this preview does not upload your photo or run an AI model.
            </p>
          </section>

          <section ref={resultsRef} className="scroll-mt-6">
            {showExample ? (
              <SampleResults species={species} lifeStage={lifeStage} />
            ) : (
              <div className="flex min-h-[520px] flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/70 px-6 py-12 text-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Dog size={30} /></span>
                <h2 className="mt-5 text-xl font-extrabold text-slate-900">Your breed insights will appear here</h2>
                <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">Add a photo and preview the planned results UI. The real analyzer will be connected to the AI service later.</p>
                <button type="button" onClick={showSampleResults} className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-teal-700 hover:text-teal-900">
                  See an example <ArrowRight size={16} />
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}

function SampleResults({ species, lifeStage }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-teal-700"><Sparkles size={15} /> Your insights</p>
          <h2 className="mt-2 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Breed & care overview</h2>
        </div>
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-amber-800"><CircleHelp size={13} /> Sample result</span>
      </div>

      <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.13em] text-slate-400">Most likely match</p>
            <h3 className="mt-1 text-2xl font-black text-slate-900">Golden Retriever</h3>
          </div>
          <span className="rounded-xl bg-teal-50 px-3 py-2 text-sm font-extrabold text-teal-800">78% match</span>
        </div>
        <div className="mt-5 h-2.5 overflow-hidden rounded-full bg-slate-100">
          <div className="h-full w-[78%] rounded-full bg-gradient-to-r from-teal-500 to-cyan-400" />
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{species}</span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">{lifeStage} profile</span>
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600">Photo estimate</span>
        </div>
        <div className="mt-6 border-t border-slate-100 pt-5">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-slate-400">Other possibilities</p>
          <div className="mt-3 space-y-3">
            {SAMPLE_PREDICTIONS.slice(1).map((prediction) => (
              <div key={prediction.breed}>
                <div className="mb-1.5 flex justify-between gap-3 text-xs">
                  <span className="font-semibold text-slate-700">{prediction.breed}</span>
                  <span className="font-bold text-slate-500">{prediction.confidence}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-slate-300" style={{ width: `${prediction.confidence}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
        <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-900">
          Example content only. Results will be generated from the uploaded photo once the AI analyzer is connected; mixed-breed pets may have several likely matches.
        </p>
      </div>

      <div>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-700"><Lightbulb size={15} /> Tailored for this profile</p>
            <h3 className="mt-1 text-xl font-extrabold text-slate-900">Care ideas to explore</h3>
          </div>
          <span className="text-xs font-medium text-slate-400">General guidance · not veterinary advice</span>
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {SAMPLE_TIPS.map(({ title, category, text, icon, tone }) => (
            <article key={category} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${tone === 'teal' ? 'bg-teal-50 text-teal-700' : tone === 'violet' ? 'bg-violet-50 text-violet-700' : 'bg-amber-50 text-amber-700'}`}>{createElement(icon, { size: 17 })}</span>
              <p className="mt-4 text-[10px] font-bold uppercase tracking-[0.13em] text-slate-400">{category}</p>
              <h4 className="mt-1 text-sm font-bold leading-5 text-slate-900">{title}</h4>
              <p className="mt-2 text-xs leading-5 text-slate-500">{text}</p>
            </article>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-teal-100 bg-teal-50/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-teal-700"><BadgeCheck size={18} /></span>
          <div>
            <p className="text-sm font-bold text-slate-900">Every pet is one of a kind</p>
            <p className="mt-1 max-w-xl text-xs leading-5 text-slate-600">Use these ideas as a starting point. Your veterinarian can help tailor care to your pet’s individual needs.</p>
          </div>
        </div>
        <Link to="/find-vets" className="inline-flex shrink-0 items-center gap-2 text-sm font-bold text-teal-800 hover:text-teal-950">Find a vet <ChevronRight size={16} /></Link>
      </div>
    </div>
  );
}
