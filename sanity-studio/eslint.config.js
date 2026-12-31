import studio from '@sanity/eslint-config-studio'

export default [
  {ignores: ['dist', '.sanity', 'node_modules']},
  ...studio,
  {
    files: ['sanity.config.js', 'sanity.cli.js'],
    languageOptions: {
      globals: {
        process: 'readonly',
      },
    },
  },
  {
    files: ['schemaTypes/**/*.js'],
    languageOptions: {
      globals: {
        URL: 'readonly',
      },
    },
  },
]
