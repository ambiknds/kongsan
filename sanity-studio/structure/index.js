import {BookIcon} from '@sanity/icons/Book'
import {CheckmarkCircleIcon} from '@sanity/icons/CheckmarkCircle'
import {DocumentTextIcon} from '@sanity/icons/DocumentText'
import {SunIcon} from '@sanity/icons/Sun'

const ORDERED_DOCUMENT_TYPES = [
  'teaching',
  'dailyTeaching',
  'verseOfTheDay',
  'quiz',
]

export const structure = (S) =>
  S.list()
    .title('Kongsan Content')
    .items([
      S.documentTypeListItem('teaching')
        .title('Teaching Posts')
        .icon(DocumentTextIcon),
      S.documentTypeListItem('dailyTeaching')
        .title('Daily Short Teachings')
        .icon(SunIcon),
      S.divider(),
      S.documentTypeListItem('verseOfTheDay')
        .title('Verse of the Day')
        .icon(BookIcon),
      S.documentTypeListItem('quiz')
        .title('Quizzes')
        .icon(CheckmarkCircleIcon),
      ...S.documentTypeListItems().filter(
        (listItem) => !ORDERED_DOCUMENT_TYPES.includes(listItem.getId()),
      ),
    ])
