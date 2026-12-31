import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BIBLE_SEARCH_MAX_QUERY_LENGTH,
  normalizeVerseSearchInput,
} from '../../lib/bible-search-api';

export default function VerseFinderSection() {
  const [query, setQuery] = useState('');
  const [validationError, setValidationError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = (event) => {
    event.preventDefault();
    const validated = normalizeVerseSearchInput(query);
    if (!validated.ok) {
      setValidationError(validated.message);
      return;
    }

    setValidationError('');
    navigate(`/verse-search?q=${encodeURIComponent(validated.query)}`);
  };

  return (
    <section
      aria-labelledby="verse-finder-heading"
      className="my-8 rounded-xl bg-gradient-to-r from-purple-50 via-pink-50 to-blue-50 p-6 shadow-md sm:p-8"
    >
      <div className="mb-6 text-center">
        <h2
          id="verse-finder-heading"
          className="text-3xl font-bold text-gray-900"
        >
          Verse Finder
        </h2>
        <p className="mt-2 text-gray-600">Search for Bible verses by keywords</p>
      </div>

      <div className="mx-auto max-w-2xl rounded-xl bg-white p-6 shadow-lg sm:p-8">
        <h3 className="mb-4 text-xl font-bold text-gray-900 sm:text-2xl">
          Bible Verse Finder
        </h3>
        <form onSubmit={handleSubmit} noValidate>
          <label htmlFor="home-verse-search" className="sr-only">
            Search Bible verses by keyword or phrase
          </label>
          <input
            id="home-verse-search"
            name="q"
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (validationError) setValidationError('');
            }}
            placeholder="Enter words or phrases"
            maxLength={BIBLE_SEARCH_MAX_QUERY_LENGTH}
            autoComplete="off"
            aria-invalid={Boolean(validationError)}
            aria-describedby={validationError ? 'home-verse-search-error' : undefined}
            className="block min-h-[44px] w-full rounded-md border border-gray-300 bg-white px-4 py-2.5 text-base text-gray-900 placeholder:text-gray-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {validationError && (
            <p
              id="home-verse-search-error"
              role="alert"
              className="mt-2 text-sm text-red-700"
            >
              {validationError}
            </p>
          )}
          <button
            type="submit"
            className="mt-3 inline-flex min-h-[44px] items-center justify-center rounded-md bg-blue-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 sm:text-base"
          >
            Search
          </button>
        </form>
      </div>
    </section>
  );
}
