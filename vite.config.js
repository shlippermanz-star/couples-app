import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Libraries go in their own files. They rarely change, so phones keep them cached
// between app updates and only download the small app code again.
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/, priority: 2 },
            { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 2 },
          ],
        },
      },
    },
  },
})
