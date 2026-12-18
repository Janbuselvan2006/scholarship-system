import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

/**
 * Buddy4Study-inspired "Live SCHOLARSHIPS" hero carousel with:
 * - Auto-sliding + left/right arrow controls + clickable slide dots
 * - Arched student photo on the right + pink/blue typography on the left
 * - Overlapping bottom search bar
 */
export default function HeroCarousel({
  slides = [],
  search,
  onSearchChange,
  isAdmin = false,
  onManageBanners,
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  // Keep index valid if slides are added/removed
  useEffect(() => {
    if (activeIndex >= slides.length) {
      setActiveIndex(0);
    }
  }, [slides.length, activeIndex]);

  // Auto-scroll every 5 seconds unless hovered
  useEffect(() => {
    if (paused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [paused, slides.length]);

  function prevSlide() {
    if (!slides.length) return;
    setActiveIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }

  function nextSlide() {
    if (!slides.length) return;
    setActiveIndex((prev) => (prev + 1) % slides.length);
  }

  if (!slides.length) return null;

  return (
    <section className="space-y-3">
      {/* Top Latest News & Alert Strip like Buddy4Study */}
      <div className="rounded-xl overflow-hidden border border-slate-200 shadow-sm text-xs">
        <div className="bg-blue-900 text-white px-4 py-1.5 flex items-center gap-3 overflow-hidden">
          <span className="px-2 py-0.5 rounded bg-orange-500 text-white font-bold shrink-0">
            LATEST NEWS
          </span>
          <p className="truncate text-blue-100">
            LIVE APPLICATIONS OPEN FOR MERIT, STEM, GIRLS IN TECH &amp; CSR SCHOLARSHIPS 2026–27
            • CHECK INSTANT ELIGIBILITY &amp; APPLY ONLINE
          </p>
        </div>
        <div className="bg-rose-600 text-white px-4 py-1 text-center font-medium">
          ALERT: SCHOLARSHIP FRAUD PREVENTION — NEVER PAY ANY FEE TO APPLY FOR SCHOLARSHIPS.
        </div>
      </div>

      {/* Section Title + Admin Customize Button */}
      <div className="flex items-center justify-between gap-3 pt-1">
        <h2 className="text-xl text-slate-700 tracking-tight">
          Live <span className="font-extrabold text-slate-900">SCHOLARSHIPS</span>
        </h2>

        {isAdmin && onManageBanners && (
          <button
            type="button"
            onClick={onManageBanners}
            className="px-3 py-1.5 rounded-lg bg-blue-900 hover:bg-blue-950 text-white text-xs font-semibold transition"
          >
            Upload / Move Banner Photos
          </button>
        )}
      </div>

      {/* Scrollable / Movable Carousel Container */}
      <div
        className="relative pb-6"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        <div className="relative bg-gradient-to-r from-white via-sky-50/40 to-sky-100/60 border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {/* Sliding Track */}
          <div
            className="flex transition-transform duration-500 ease-out"
            style={{ transform: `translateX(-${activeIndex * 100}%)` }}
          >
            {slides.map((slide) => (
              <div
                key={slide.id}
                className="w-full shrink-0 grid grid-cols-1 md:grid-cols-12 items-center gap-6 px-8 sm:px-14 pt-8 pb-12"
              >
                {/* Left Content */}
                <div className="md:col-span-7 space-y-3">
                  <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 leading-tight">
                    {slide.title}
                  </h3>
                  <p className="text-base sm:text-lg font-medium text-sky-600 leading-snug">
                    {slide.subtitle}
                  </p>
                  <p className="text-base sm:text-lg font-bold text-pink-700">
                    {slide.awardText}
                  </p>
                  <div className="pt-2">
                    <Link
                      to={
                        slide.scholarshipId
                          ? `/scholarship/${slide.scholarshipId}`
                          : "/scholarships"
                      }
                      className="inline-block px-5 py-2.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-white text-sm font-semibold shadow-sm transition"
                    >
                      Apply now
                    </Link>
                  </div>
                </div>

                {/* Right Arched Photo Frame */}
                <div className="md:col-span-5 relative flex justify-center items-end">
                  <div className="relative w-64 sm:w-80 h-52 sm:h-60">
                    {/* Decorative blue circles */}
                    <div className="absolute -left-5 top-8 w-12 h-12 rounded-full bg-sky-500/90 z-0" />
                    <div className="absolute -right-3 bottom-6 w-10 h-10 rounded-full bg-sky-300/80 z-0" />

                    {/* Curved Arch Image */}
                    <div className="relative z-10 w-full h-full rounded-t-[160px] rounded-b-xl overflow-hidden border-4 border-white shadow-md bg-slate-200">
                      {slide.imageUrl ? (
                        <img
                          src={slide.imageUrl}
                          alt={slide.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-blue-800 to-sky-500 flex items-center justify-center text-white text-sm font-semibold">
                          Upload Banner Photo
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Left & Right Arrow Buttons */}
          {slides.length > 1 && (
            <>
              <button
                type="button"
                onClick={prevSlide}
                aria-label="Previous slide"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow flex items-center justify-center text-slate-700 font-bold"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={nextSlide}
                aria-label="Next slide"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white/90 hover:bg-white border border-slate-200 shadow flex items-center justify-center text-slate-700 font-bold"
              >
                ›
              </button>
            </>
          )}

          {/* Slide Dots */}
          {slides.length > 1 && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex items-center gap-2">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === activeIndex ? "w-6 bg-sky-600" : "w-2 bg-slate-300"
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Floating Search Bar overlapping bottom of carousel */}
        <div className="max-w-3xl mx-auto -mt-6 relative z-10 px-4">
          <div className="bg-white border border-slate-200 rounded-xl shadow-md px-4 py-2.5 flex items-center gap-3">
            <span className="text-slate-400 text-lg">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search scholarships and other education funding opportunities"
              className="w-full text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
