import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/noto-sans-sc/index.css'
import '@fontsource/zcool-xiaowei/index.css'
import { App } from './app/App'
import './styles/tokens.css'
import './styles/global.css'
import './styles/auth.css'
import './styles/learning.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
