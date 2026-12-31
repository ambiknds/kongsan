import {defineCliConfig} from 'sanity/cli'

const projectId = process.env.SANITY_STUDIO_PROJECT_ID || 's1n51hwm'
const dataset = process.env.SANITY_STUDIO_DATASET || 'production'

export default defineCliConfig({
  api: {
    projectId,
    dataset,
  },
  deployment: {
    /**
     * Enable automatic minor/patch updates for Sanity Studio.
     * Keep `appId` unset until the owner confirms whether to reuse the
     * previous Studio's appId or deploy a new hosted Studio instance.
     */
    autoUpdates: true,
  },
})
