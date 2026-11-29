import { onlineManager } from '@tanstack/react-query'
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import App from './App.tsx'
import { createPersister, persistOptions } from './api/persist'
import { createQueryClient } from './api/queryClient'
import { YellowLimitProvider } from './app/YellowLimitProvider'
import { SessionProvider } from './features/auth/session'
import { resumeCheckInsOnRestore } from './features/checkin/queue'
import { resumeTasks } from './features/tasks/queue'
import { startTheme } from './lib/theme'
import '@fontsource-variable/bricolage-grotesque/opsz.css'
import '@fontsource/hanken-grotesk/400.css'
import '@fontsource/hanken-grotesk/500.css'
import '@fontsource/hanken-grotesk/600.css'
import '@fontsource/geist-mono/400.css'
import '@fontsource/geist-mono/500.css'
import './index.css'

// TanStack assumes online until an `offline` event; a cold offline launch must pause instead of retrying.
onlineManager.setOnline(navigator.onLine)

startTheme()

const queryClient = createQueryClient()
const persister = createPersister()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions(persister)}
      onSuccess={() => { resumeCheckInsOnRestore(queryClient); void resumeTasks(queryClient) }}>
      <BrowserRouter>
        <SessionProvider>
          <YellowLimitProvider>
            <App />
          </YellowLimitProvider>
        </SessionProvider>
      </BrowserRouter>
    </PersistQueryClientProvider>
  </StrictMode>,
)
