import { House } from 'lucide-react';
import defaultHeroImage from '../../assets/hero1.jpg';

export default function HeroShowcase({
    image = defaultHeroImage,
    alt = 'BuildMate construction site, blueprints, and safety helmet',
}) {
    return (
        <section className="relative min-w-0 w-full">
            <div className="relative h-[230px] w-full overflow-hidden rounded-2xl shadow-md sm:h-[310px] md:h-[370px] lg:h-[450px] lg:rounded-l-[140px] lg:rounded-r-2xl xl:h-[510px]">
                <img
                    src={image}
                    alt={alt}
                    className="h-full w-full object-cover object-center"
                />

                <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-[#0b1d39]/25 via-transparent to-amber-300/10" />

                <svg
                    viewBox="0 0 120 600"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 -left-px hidden h-full w-14 lg:block"
                >
                    <path
                        d="M0,0 C110,180 110,420 0,600 L0,0 Z"
                        fill="#f59e0b"
                    />
                    <path
                        d="M0,0 C92,180 92,420 0,600 L0,0 Z"
                        fill="#0b1d39"
                    />
                </svg>

                <div
                    aria-hidden="true"
                    className="absolute bottom-3.5 right-3.5 flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#0b1d39] bg-amber-400 text-[#0b1d39] shadow-md sm:bottom-6 sm:right-6 sm:h-12 sm:w-12"
                >
                    <House className="h-5 w-5 sm:h-6 sm:w-6" strokeWidth={2.2} />
                </div>
            </div>
        </section>
    );
}