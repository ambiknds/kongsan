import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function FeaturedSection({
  title,
  linkTo,
  linkLabel = 'View more',
  headingId,
  children,
}) {
  return (
    <section className="py-8" aria-labelledby={headingId}>
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 id={headingId} className="text-2xl font-bold text-gray-900">
          {title}
        </h2>
        {linkTo && (
          <Link
            to={linkTo}
            className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded px-1 text-sm font-medium text-indigo-600 hover:text-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 sm:text-base"
          >
            {linkLabel}
            <ChevronRight className="ml-1 h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
