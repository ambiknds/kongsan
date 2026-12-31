import { handleSearchVerses } from './_lib/bible-search-service.js';

export { handleSearchVerses };

export default async function handler(request) {
  return handleSearchVerses(request);
}
