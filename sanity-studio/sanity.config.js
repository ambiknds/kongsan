import {defineConfig} from 'sanity'
import {structureTool} from 'sanity/structure'
import {visionTool} from '@sanity/vision'
import {schemaTypes} from './schemaTypes/index.js'
import {structure} from './structure/index.js'

const projectId =
  (typeof process !== 'undefined' && process.env?.SANITY_STUDIO_PROJECT_ID) || 's1n51hwm'
const dataset =
  (typeof process !== 'undefined' && process.env?.SANITY_STUDIO_DATASET) || 'production'

export default defineConfig({
  name: 'default',
  title: 'Kongsan Studio',

  projectId,
  dataset,

  plugins: [structureTool({structure}), visionTool()],

  schema: {
    types: schemaTypes,
  },
})
