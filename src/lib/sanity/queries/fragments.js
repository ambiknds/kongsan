import { PUBLISHED_FILTER } from '../config.js';

export { PUBLISHED_FILTER };

/**
 * Image projection for image fields that carry a nested `alt` field
 * (e.g., `teaching.imageUrl`, `quiz.image`).
 */
export const IMAGE_PROJECTION = /* groq */ `
  asset->{
    _id,
    url,
    metadata {
      lqip,
      dimensions {
        width,
        height,
        aspectRatio
      }
    }
  },
  alt,
  hotspot,
  crop
`;

/**
 * Image projection for image fields whose `alt` text is stored on a sibling
 * field (e.g., `dailyTeaching.image` + `dailyTeaching.imageAlt`,
 * `teachingImage.image` + `teachingImage.alt`).
 */
export const IMAGE_NO_ALT_PROJECTION = /* groq */ `
  asset->{
    _id,
    url,
    metadata {
      lqip,
      dimensions {
        width,
        height,
        aspectRatio
      }
    }
  },
  hotspot,
  crop
`;

export const BIBLE_REFERENCE_PROJECTION = /* groq */ `
  book,
  chapter,
  verses,
  translation,
  note
`;

export const SEO_PROJECTION = /* groq */ `
  title,
  description
`;

export const PORTABLE_TEXT_BODY_PROJECTION = /* groq */ `
  body[] {
    ...,
    _type == "teachingImage" => {
      _key,
      _type,
      alt,
      caption,
      credit,
      image {
        ${IMAGE_NO_ALT_PROJECTION}
      }
    },
    _type == "scriptureQuote" => {
      _key,
      _type,
      text,
      reference {
        ${BIBLE_REFERENCE_PROJECTION}
      }
    },
    markDefs[] {
      ...,
      _type == "bibleReferenceInline" => {
        _key,
        _type,
        reference {
          ${BIBLE_REFERENCE_PROJECTION}
        }
      }
    }
  }
`;
