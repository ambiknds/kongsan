/**
 * Server-side authoritative quiz bank migrated and cleaned from the repository's
 * original `src/data/bibleQuiz.json`.
 *
 * SECURITY RULE:
 * - Kept strictly under `netlify/functions/_lib/` so answer keys, explanations,
 *   and scripture references are NEVER imported into `src/` or bundled into `dist/`.
 * - Always served through the exact same whitelist sanitizers (`quiz-public.js`)
 *   and authoritative server-side grader (`quiz-grading.js`) as Sanity documents.
 * - Used automatically ONLY when the private Sanity quiz dataset env vars
 *   (`SANITY_PROJECT_ID`, `SANITY_QUIZ_DATASET`, `SANITY_API_READ_TOKEN`) are not
 *   yet configured. Once Sanity's private dataset is configured, Sanity takes
 *   precedence automatically.
 *
 * Cleanup applied vs. raw 50-item `src/data/bibleQuiz.json`:
 * - Removed 7 duplicate / near-duplicate items (IDs 7, 21, 29, 33, 37, 38, 47).
 * - Clarified 3 ambiguous prompts (IDs 13, 32, 41) for biblical accuracy.
 * - Grouped all 43 unique questions once across 3 focused public quizzes.
 */

const QUIZ_PUBLISHED_AT = '2026-12-31T00:00:00.000Z';

export const LEGACY_QUIZZES = Object.freeze([
  {
    _id: 'legacy-bible-knowledge-quiz',
    title: 'Bible Knowledge Quiz',
    slug: 'bible-knowledge-quiz',
    description:
      'Test your understanding of key Bible books, verses, and teachings in this overview quiz.',
    image: null,
    category: 'Bible Overview',
    difficulty: 'beginner',
    publishedAt: QUIZ_PUBLISHED_AT,
    featured: true,
    questions: [
      {
        questionId: 'bk-q02',
        prompt: 'What is the first book of the Bible?',
        options: [
          { optionId: 'a', text: 'Exodus' },
          { optionId: 'b', text: 'Genesis' },
          { optionId: 'c', text: 'Psalms' },
          { optionId: 'd', text: 'Leviticus' },
        ],
        correctOptionId: 'b',
        explanation:
          'Genesis is the first book of the Bible, recounting the creation of the world.',
        scriptureReference: { book: 'genesis', chapter: 1, verses: '1' },
      },
      {
        questionId: 'bk-q16',
        prompt: 'What is the last book of the Bible?',
        options: [
          { optionId: 'a', text: 'Revelation' },
          { optionId: 'b', text: 'Hebrews' },
          { optionId: 'c', text: 'Jude' },
          { optionId: 'd', text: 'James' },
        ],
        correctOptionId: 'a',
        explanation: 'Revelation is the last book of the Bible, written by John.',
        scriptureReference: null,
      },
      {
        questionId: 'bk-q34',
        prompt: 'What is the longest book in the Bible?',
        options: [
          { optionId: 'a', text: 'Genesis' },
          { optionId: 'b', text: 'Isaiah' },
          { optionId: 'c', text: 'Psalms' },
          { optionId: 'd', text: 'Jeremiah' },
        ],
        correctOptionId: 'c',
        explanation: 'Psalms is the longest book in the Bible with 150 chapters.',
        scriptureReference: null,
      },
      {
        questionId: 'bk-q06',
        prompt: 'What is the shortest verse in the Bible?',
        options: [
          { optionId: 'a', text: '"Jesus wept."' },
          { optionId: 'b', text: '"God is love."' },
          { optionId: 'c', text: '"Rejoice always."' },
          { optionId: 'd', text: '"Pray continually."' },
        ],
        correctOptionId: 'a',
        explanation: '"Jesus wept" is the shortest verse in the Bible (John 11:35).',
        scriptureReference: { book: 'john', chapter: 11, verses: '35' },
      },
      {
        questionId: 'bk-q13',
        prompt: 'Which language was most of the Old Testament originally written in?',
        options: [
          { optionId: 'a', text: 'Latin' },
          { optionId: 'b', text: 'Hebrew' },
          { optionId: 'c', text: 'Greek' },
          { optionId: 'd', text: 'Aramaic' },
        ],
        correctOptionId: 'b',
        explanation:
          'The Old Testament was primarily written in Hebrew (with small portions in Aramaic), while the New Testament was written in Greek.',
        scriptureReference: null,
      },
      {
        questionId: 'bk-q08',
        prompt: 'How many disciples did Jesus have?',
        options: [
          { optionId: 'a', text: '10' },
          { optionId: 'b', text: '11' },
          { optionId: 'c', text: '12' },
          { optionId: 'd', text: '13' },
        ],
        correctOptionId: 'c',
        explanation: 'Jesus had 12 disciples who followed Him during His ministry.',
        scriptureReference: null,
      },
      {
        questionId: 'bk-q24',
        prompt: 'How many days did God take to create the world?',
        options: [
          { optionId: 'a', text: '5' },
          { optionId: 'b', text: '6' },
          { optionId: 'c', text: '7' },
          { optionId: 'd', text: '8' },
        ],
        correctOptionId: 'b',
        explanation:
          'God created the world in six days and rested on the seventh (Genesis 1).',
        scriptureReference: { book: 'genesis', chapter: 1 },
      },
      {
        questionId: 'bk-q28',
        prompt: 'How many fruits of the Spirit are mentioned in Galatians 5:22-23?',
        options: [
          { optionId: 'a', text: '7' },
          { optionId: 'b', text: '8' },
          { optionId: 'c', text: '9' },
          { optionId: 'd', text: '10' },
        ],
        correctOptionId: 'c',
        explanation:
          'There are 9 fruits of the Spirit mentioned in Galatians 5:22-23.',
        scriptureReference: { book: 'galatians', chapter: 5, verses: '22-23' },
      },
      {
        questionId: 'bk-q18',
        prompt: 'How many plagues did God send on Egypt?',
        options: [
          { optionId: 'a', text: '7' },
          { optionId: 'b', text: '10' },
          { optionId: 'c', text: '12' },
          { optionId: 'd', text: '14' },
        ],
        correctOptionId: 'b',
        explanation:
          'God sent 10 plagues on Egypt to free the Israelites (Exodus 7-12).',
        scriptureReference: { book: 'exodus', chapter: 7 },
      },
      {
        questionId: 'bk-q36',
        prompt: 'Which book of the Bible contains the Ten Commandments?',
        options: [
          { optionId: 'a', text: 'Genesis' },
          { optionId: 'b', text: 'Exodus' },
          { optionId: 'c', text: 'Leviticus' },
          { optionId: 'd', text: 'Deuteronomy' },
        ],
        correctOptionId: 'b',
        explanation: 'The Ten Commandments are found in Exodus 20:1-17.',
        scriptureReference: { book: 'exodus', chapter: 20, verses: '1-17' },
      },
      {
        questionId: 'bk-q20',
        prompt: "What is the meaning of the name 'Emmanuel'?",
        options: [
          { optionId: 'a', text: 'God with us' },
          { optionId: 'b', text: 'God is love' },
          { optionId: 'c', text: 'God saves' },
          { optionId: 'd', text: "God's strength" },
        ],
        correctOptionId: 'a',
        explanation: "Emmanuel means 'God with us' (Matthew 1:23).",
        scriptureReference: { book: 'matthew', chapter: 1, verses: '23' },
      },
      {
        questionId: 'bk-q14',
        prompt: "Who is called the 'Prince of Peace' in the Bible?",
        options: [
          { optionId: 'a', text: 'David' },
          { optionId: 'b', text: 'Solomon' },
          { optionId: 'c', text: 'Jesus' },
          { optionId: 'd', text: 'Isaiah' },
        ],
        correctOptionId: 'c',
        explanation: "Jesus is called the 'Prince of Peace' in Isaiah 9:6.",
        scriptureReference: { book: 'isaiah', chapter: 9, verses: '6' },
      },
      {
        questionId: 'bk-q22',
        prompt: 'What is the Great Commission?',
        options: [
          { optionId: 'a', text: 'To love one another' },
          { optionId: 'b', text: 'To spread the gospel' },
          { optionId: 'c', text: 'To observe the Sabbath' },
          { optionId: 'd', text: 'To fast and pray' },
        ],
        correctOptionId: 'b',
        explanation:
          "The Great Commission is Jesus' command to spread the gospel (Matthew 28:19-20).",
        scriptureReference: { book: 'matthew', chapter: 28, verses: '19-20' },
      },
      {
        questionId: 'bk-q48',
        prompt: 'Who wrote most of the Psalms?',
        options: [
          { optionId: 'a', text: 'Moses' },
          { optionId: 'b', text: 'Solomon' },
          { optionId: 'c', text: 'David' },
          { optionId: 'd', text: 'Asaph' },
        ],
        correctOptionId: 'c',
        explanation:
          'David wrote most of the Psalms, though others contributed as well.',
        scriptureReference: null,
      },
      {
        questionId: 'bk-q41',
        prompt:
          'Which city is called the City of David in Luke 2:4, where Jesus was born?',
        options: [
          { optionId: 'a', text: 'Jericho' },
          { optionId: 'b', text: 'Jerusalem' },
          { optionId: 'c', text: 'Bethlehem' },
          { optionId: 'd', text: 'Nazareth' },
        ],
        correctOptionId: 'c',
        explanation:
          'Bethlehem is known as the City of David in Luke 2:4, where Jesus was born.',
        scriptureReference: { book: 'luke', chapter: 2, verses: '4' },
      },
    ],
  },
  {
    _id: 'legacy-old-testament-stories',
    title: 'Old Testament Stories & People',
    slug: 'old-testament-stories',
    description:
      'Review classic Old Testament accounts from Creation and Noah to the prophets and kings of Israel.',
    image: null,
    category: 'Old Testament',
    difficulty: 'beginner',
    publishedAt: QUIZ_PUBLISHED_AT,
    featured: false,
    questions: [
      {
        questionId: 'ot-q09',
        prompt: 'Who was the first man created by God?',
        options: [
          { optionId: 'a', text: 'Abraham' },
          { optionId: 'b', text: 'Noah' },
          { optionId: 'c', text: 'Adam' },
          { optionId: 'd', text: 'Moses' },
        ],
        correctOptionId: 'c',
        explanation: 'Adam was the first man created by God (Genesis 2:7).',
        scriptureReference: { book: 'genesis', chapter: 2, verses: '7' },
      },
      {
        questionId: 'ot-q15',
        prompt: 'Who is the first woman mentioned in the Bible?',
        options: [
          { optionId: 'a', text: 'Eve' },
          { optionId: 'b', text: 'Sarah' },
          { optionId: 'c', text: 'Mary' },
          { optionId: 'd', text: 'Ruth' },
        ],
        correctOptionId: 'a',
        explanation: 'Eve was the first woman mentioned in the Bible (Genesis 2:22).',
        scriptureReference: { book: 'genesis', chapter: 2, verses: '22' },
      },
      {
        questionId: 'ot-q32',
        prompt: 'What command did God give Adam in the garden regarding the trees?',
        options: [
          { optionId: 'a', text: 'Do not eat from the tree of knowledge of good and evil' },
          { optionId: 'b', text: 'Be fruitful and multiply' },
          { optionId: 'c', text: 'Name the animals' },
          { optionId: 'd', text: 'Keep the Sabbath holy' },
        ],
        correctOptionId: 'a',
        explanation:
          'God commanded Adam not to eat from the tree of knowledge of good and evil (Genesis 2:16-17).',
        scriptureReference: { book: 'genesis', chapter: 2, verses: '16-17' },
      },
      {
        questionId: 'ot-q01',
        prompt: 'Who built the ark to survive the great flood?',
        options: [
          { optionId: 'a', text: 'Abraham' },
          { optionId: 'b', text: 'Moses' },
          { optionId: 'c', text: 'Noah' },
          { optionId: 'd', text: 'David' },
        ],
        correctOptionId: 'c',
        explanation:
          'Noah built the ark as instructed by God to survive the great flood (Genesis 6:14).',
        scriptureReference: { book: 'genesis', chapter: 6, verses: '14' },
      },
      {
        questionId: 'ot-q25',
        prompt: 'What was the Tower of Babel built for?',
        options: [
          { optionId: 'a', text: 'Worshiping idols' },
          { optionId: 'b', text: 'Reaching heaven' },
          { optionId: 'c', text: 'Storing food' },
          { optionId: 'd', text: 'Defense against enemies' },
        ],
        correctOptionId: 'b',
        explanation:
          'The Tower of Babel was built to reach heaven, which led to God confusing their language (Genesis 11:1-9).',
        scriptureReference: { book: 'genesis', chapter: 11, verses: '1-9' },
      },
      {
        questionId: 'ot-q27',
        prompt: 'Who is the father of many nations?',
        options: [
          { optionId: 'a', text: 'Moses' },
          { optionId: 'b', text: 'David' },
          { optionId: 'c', text: 'Abraham' },
          { optionId: 'd', text: 'Jacob' },
        ],
        correctOptionId: 'c',
        explanation:
          'Abraham is called the father of many nations (Genesis 17:4).',
        scriptureReference: { book: 'genesis', chapter: 17, verses: '4' },
      },
      {
        questionId: 'ot-q46',
        prompt: "What was the name of Abraham's wife?",
        options: [
          { optionId: 'a', text: 'Sarah' },
          { optionId: 'b', text: 'Rebekah' },
          { optionId: 'c', text: 'Rachel' },
          { optionId: 'd', text: 'Leah' },
        ],
        correctOptionId: 'a',
        explanation: 'Sarah was the wife of Abraham (Genesis 17:15).',
        scriptureReference: { book: 'genesis', chapter: 17, verses: '15' },
      },
      {
        questionId: 'ot-q12',
        prompt: 'Who received the Ten Commandments from God?',
        options: [
          { optionId: 'a', text: 'Moses' },
          { optionId: 'b', text: 'Aaron' },
          { optionId: 'c', text: 'Joshua' },
          { optionId: 'd', text: 'Elijah' },
        ],
        correctOptionId: 'a',
        explanation: 'Moses received the Ten Commandments on Mount Sinai.',
        scriptureReference: { book: 'exodus', chapter: 20, verses: '1-17' },
      },
      {
        questionId: 'ot-q26',
        prompt: 'What food did God provide for the Israelites in the wilderness?',
        options: [
          { optionId: 'a', text: 'Bread' },
          { optionId: 'b', text: 'Manna' },
          { optionId: 'c', text: 'Fish' },
          { optionId: 'd', text: 'Honey' },
        ],
        correctOptionId: 'b',
        explanation:
          'God provided manna for the Israelites in the wilderness (Exodus 16:15).',
        scriptureReference: { book: 'exodus', chapter: 16, verses: '15' },
      },
      {
        questionId: 'ot-q31',
        prompt: 'Who led the Israelites into the Promised Land?',
        options: [
          { optionId: 'a', text: 'Moses' },
          { optionId: 'b', text: 'Joshua' },
          { optionId: 'c', text: 'Aaron' },
          { optionId: 'd', text: 'Caleb' },
        ],
        correctOptionId: 'b',
        explanation:
          'Joshua led the Israelites into the Promised Land after Moses died (Joshua 1:1-2).',
        scriptureReference: { book: 'joshua', chapter: 1, verses: '1-2' },
      },
      {
        questionId: 'ot-q05',
        prompt: 'Who was the strongest man in the Bible?',
        options: [
          { optionId: 'a', text: 'Samson' },
          { optionId: 'b', text: 'David' },
          { optionId: 'c', text: 'Goliath' },
          { optionId: 'd', text: 'Solomon' },
        ],
        correctOptionId: 'a',
        explanation:
          'Samson was given supernatural strength by God but lost it when his hair was cut (Judges 13-16).',
        scriptureReference: { book: 'judges', chapter: 13 },
      },
      {
        questionId: 'ot-q44',
        prompt: 'Who was the mother of Samuel, the prophet?',
        options: [
          { optionId: 'a', text: 'Hannah' },
          { optionId: 'b', text: 'Elizabeth' },
          { optionId: 'c', text: 'Sarah' },
          { optionId: 'd', text: 'Rebekah' },
        ],
        correctOptionId: 'a',
        explanation: 'Hannah was the mother of Samuel (1 Samuel 1:20).',
        scriptureReference: { book: '1-samuel', chapter: 1, verses: '20' },
      },
      {
        questionId: 'ot-q23',
        prompt: 'Who was the first king of Israel?',
        options: [
          { optionId: 'a', text: 'David' },
          { optionId: 'b', text: 'Saul' },
          { optionId: 'c', text: 'Solomon' },
          { optionId: 'd', text: 'Samuel' },
        ],
        correctOptionId: 'b',
        explanation: 'Saul was the first king of Israel (1 Samuel 10:1).',
        scriptureReference: { book: '1-samuel', chapter: 10, verses: '1' },
      },
      {
        questionId: 'ot-q17',
        prompt: 'Who killed Goliath?',
        options: [
          { optionId: 'a', text: 'Saul' },
          { optionId: 'b', text: 'David' },
          { optionId: 'c', text: 'Samson' },
          { optionId: 'd', text: 'Absalom' },
        ],
        correctOptionId: 'b',
        explanation:
          'David killed Goliath with a sling and a stone (1 Samuel 17:49).',
        scriptureReference: { book: '1-samuel', chapter: 17, verses: '49' },
      },
      {
        questionId: 'ot-q45',
        prompt: 'Which king built the temple in Jerusalem?',
        options: [
          { optionId: 'a', text: 'David' },
          { optionId: 'b', text: 'Solomon' },
          { optionId: 'c', text: 'Saul' },
          { optionId: 'd', text: 'Hezekiah' },
        ],
        correctOptionId: 'b',
        explanation: 'King Solomon built the temple in Jerusalem (1 Kings 6).',
        scriptureReference: { book: '1-kings', chapter: 6 },
      },
      {
        questionId: 'ot-q03',
        prompt: "Who was thrown into the lions' den?",
        options: [
          { optionId: 'a', text: 'David' },
          { optionId: 'b', text: 'Daniel' },
          { optionId: 'c', text: 'Solomon' },
          { optionId: 'd', text: 'Joseph' },
        ],
        correctOptionId: 'b',
        explanation:
          "Daniel was thrown into the lions' den for praying to God against King Darius's decree (Daniel 6:16-22).",
        scriptureReference: { book: 'daniel', chapter: 6, verses: '16-22' },
      },
      {
        questionId: 'ot-q35',
        prompt: 'Who was swallowed by a great fish?',
        options: [
          { optionId: 'a', text: 'Jonah' },
          { optionId: 'b', text: 'Job' },
          { optionId: 'c', text: 'Elijah' },
          { optionId: 'd', text: 'Elisha' },
        ],
        correctOptionId: 'a',
        explanation:
          "Jonah was swallowed by a great fish after disobeying God's command (Jonah 1:17).",
        scriptureReference: { book: 'jonah', chapter: 1, verses: '17' },
      },
    ],
  },
  {
    _id: 'legacy-gospels-and-early-church',
    title: 'Gospels & Early Church',
    slug: 'gospels-and-early-church',
    description:
      'Challenge yourself on the miracles of Jesus, the disciples, and the early church in Acts.',
    image: null,
    category: 'New Testament',
    difficulty: 'beginner',
    publishedAt: QUIZ_PUBLISHED_AT,
    featured: false,
    questions: [
      {
        questionId: 'nt-q19',
        prompt: 'What was the first miracle of Jesus?',
        options: [
          { optionId: 'a', text: 'Healing a blind man' },
          { optionId: 'b', text: 'Feeding the 5000' },
          { optionId: 'c', text: 'Turning water into wine' },
          { optionId: 'd', text: 'Walking on water' },
        ],
        correctOptionId: 'c',
        explanation:
          'Jesus turned water into wine at a wedding in Cana (John 2:1-11).',
        scriptureReference: { book: 'john', chapter: 2, verses: '1-11' },
      },
      {
        questionId: 'nt-q42',
        prompt: 'What did Jesus feed to the 5,000?',
        options: [
          { optionId: 'a', text: 'Fish and bread' },
          { optionId: 'b', text: 'Meat and wine' },
          { optionId: 'c', text: 'Fruits and honey' },
          { optionId: 'd', text: 'Manna' },
        ],
        correctOptionId: 'a',
        explanation:
          'Jesus fed the 5,000 with five loaves and two fish (Matthew 14:13-21).',
        scriptureReference: { book: 'matthew', chapter: 14, verses: '13-21' },
      },
      {
        questionId: 'nt-q30',
        prompt: 'Which disciple walked on water with Jesus?',
        options: [
          { optionId: 'a', text: 'John' },
          { optionId: 'b', text: 'Peter' },
          { optionId: 'c', text: 'James' },
          { optionId: 'd', text: 'Andrew' },
        ],
        correctOptionId: 'b',
        explanation:
          'Peter walked on water with Jesus but began to sink when he doubted (Matthew 14:29-30).',
        scriptureReference: { book: 'matthew', chapter: 14, verses: '29-30' },
      },
      {
        questionId: 'nt-q43',
        prompt: 'What was the occupation of the apostle Peter?',
        options: [
          { optionId: 'a', text: 'Tax collector' },
          { optionId: 'b', text: 'Fisherman' },
          { optionId: 'c', text: 'Carpenter' },
          { optionId: 'd', text: 'Shepherd' },
        ],
        correctOptionId: 'b',
        explanation:
          'Peter was a fisherman before following Jesus (Matthew 4:18).',
        scriptureReference: { book: 'matthew', chapter: 4, verses: '18' },
      },
      {
        questionId: 'nt-q04',
        prompt: 'Which disciple denied Jesus three times?',
        options: [
          { optionId: 'a', text: 'John' },
          { optionId: 'b', text: 'Matthew' },
          { optionId: 'c', text: 'Peter' },
          { optionId: 'd', text: 'Andrew' },
        ],
        correctOptionId: 'c',
        explanation:
          'Peter denied knowing Jesus three times before the rooster crowed, as Jesus had predicted (Matthew 26:69-75).',
        scriptureReference: { book: 'matthew', chapter: 26, verses: '69-75' },
      },
      {
        questionId: 'nt-q39',
        prompt: 'Who betrayed Jesus for 30 pieces of silver?',
        options: [
          { optionId: 'a', text: 'Peter' },
          { optionId: 'b', text: 'Judas Iscariot' },
          { optionId: 'c', text: 'Thomas' },
          { optionId: 'd', text: 'Bartholomew' },
        ],
        correctOptionId: 'b',
        explanation:
          'Judas Iscariot betrayed Jesus for 30 pieces of silver (Matthew 26:14-16).',
        scriptureReference: { book: 'matthew', chapter: 26, verses: '14-16' },
      },
      {
        questionId: 'nt-q11',
        prompt: 'What is the name of the place where Jesus was crucified?',
        options: [
          { optionId: 'a', text: 'Bethlehem' },
          { optionId: 'b', text: 'Nazareth' },
          { optionId: 'c', text: 'Golgotha' },
          { optionId: 'd', text: 'Jerusalem' },
        ],
        correctOptionId: 'c',
        explanation:
          "Jesus was crucified at Golgotha, also known as 'the place of the skull.'",
        scriptureReference: null,
      },
      {
        questionId: 'nt-q50',
        prompt: 'Who was the disciple known as the doubter?',
        options: [
          { optionId: 'a', text: 'Peter' },
          { optionId: 'b', text: 'Thomas' },
          { optionId: 'c', text: 'Andrew' },
          { optionId: 'd', text: 'John' },
        ],
        correctOptionId: 'b',
        explanation:
          "Thomas was known as the doubter because he doubted Jesus' resurrection until he saw Him (John 20:24-29).",
        scriptureReference: { book: 'john', chapter: 20, verses: '24-29' },
      },
      {
        questionId: 'nt-q49',
        prompt: 'What was the first miracle performed by Peter in Acts?',
        options: [
          { optionId: 'a', text: 'Healing a lame man' },
          { optionId: 'b', text: 'Raising the dead' },
          { optionId: 'c', text: 'Speaking in tongues' },
          { optionId: 'd', text: 'Feeding the hungry' },
        ],
        correctOptionId: 'a',
        explanation:
          'Peter healed a lame man at the temple gate (Acts 3:6-8).',
        scriptureReference: { book: 'acts', chapter: 3, verses: '6-8' },
      },
      {
        questionId: 'nt-q40',
        prompt: "What was Paul's name before he became a Christian?",
        options: [
          { optionId: 'a', text: 'Simon' },
          { optionId: 'b', text: 'Saul' },
          { optionId: 'c', text: 'Peter' },
          { optionId: 'd', text: 'Barnabas' },
        ],
        correctOptionId: 'b',
        explanation:
          'Paul was known as Saul before his conversion (Acts 9:1-9).',
        scriptureReference: { book: 'acts', chapter: 9, verses: '1-9' },
      },
      {
        questionId: 'nt-q10',
        prompt: 'Who is known as the apostle to the Gentiles?',
        options: [
          { optionId: 'a', text: 'Peter' },
          { optionId: 'b', text: 'Paul' },
          { optionId: 'c', text: 'John' },
          { optionId: 'd', text: 'James' },
        ],
        correctOptionId: 'b',
        explanation:
          'Paul is known as the apostle to the Gentiles (Romans 11:13).',
        scriptureReference: { book: 'romans', chapter: 11, verses: '13' },
      },
    ],
  },
]);

export function listLegacyQuizzes({ page = 1, pageSize = 12, category, difficulty } = {}) {
  const filtered = LEGACY_QUIZZES.filter((quiz) => {
    if (category && quiz.category !== category) return false;
    if (difficulty && quiz.difficulty !== difficulty) return false;
    return true;
  });

  const start = (page - 1) * pageSize;
  const end = start + pageSize;
  const items = filtered.slice(start, end).map((quiz) => ({
    ...quiz,
    questionCount: quiz.questions.length,
  }));

  return {
    items,
    total: filtered.length,
  };
}

export function findLegacyQuizBySlug(slug) {
  if (typeof slug !== 'string') return null;
  return LEGACY_QUIZZES.find((quiz) => quiz.slug === slug) || null;
}

export function findLegacyQuizById(quizId) {
  if (typeof quizId !== 'string') return null;
  return LEGACY_QUIZZES.find((quiz) => quiz._id === quizId) || null;
}
