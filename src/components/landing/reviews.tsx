import { ButtonLink } from "@/components/ui/primitives";

export type Review = { name: string; detail: string; text: string };

/** Only what real account holders wrote and the owner approved. With none yet, it says that. */
export function Reviews({ reviews }: { reviews: Review[] }) {
  return (
    <section id="reviews" data-section="reviews" className="relative z-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-[90rem] gap-x-14 gap-y-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_2.4fr] lg:px-12">
        <div>
          <h2 className="text-[clamp(1.75rem,1.2rem+2vw,2.75rem)]">What people say</h2>
          <p className="mt-4 max-w-[40ch] text-soft">Written by account holders who have scored a resume here. We read each one before it goes up, and we don&rsquo;t change the words.</p>
          {reviews.length > 0 && (
            <ButtonLink href="/dashboard/settings#review" tone="plain" className="mt-6">
              Write yours
            </ButtonLink>
          )}
        </div>
        {reviews.length ? (
          <ul className={reviews.length > 1 ? "gap-x-12 md:columns-2" : ""}>
            {reviews.map((r, i) => (
              <li key={i} className="mb-10 break-inside-avoid border-t-[3px] border-brass pt-5">
                <blockquote className={reviews.length > 1 ? "text-[1.1875rem] leading-relaxed" : "text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] leading-snug"}>
                  <p className="whitespace-pre-line [overflow-wrap:anywhere]">{r.text}</p>
                </blockquote>
                <p className="mt-4 text-sm">
                  <span className="font-semibold">{r.name}</span>
                  {r.detail && <span className="block text-soft">{r.detail}</span>}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="border-t-[3px] border-brass pt-6">
            <p className="max-w-[34ch] text-[clamp(1.375rem,1.1rem+1vw,1.875rem)] font-semibold leading-snug">No reviews yet. What goes here will come from people who used it.</p>
            <p className="mt-3 max-w-[56ch] text-soft">Score a resume, see if it helped, then say so in Settings. Good or bad, yours could be the first one here.</p>
            <ButtonLink href="/dashboard/settings#review" className="mt-7">
              Write the first review
            </ButtonLink>
          </div>
        )}
      </div>
    </section>
  );
}
