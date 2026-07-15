import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/zcool-xiaowei/chinese-simplified.css'
import '@fontsource/zcool-xiaowei/latin.css'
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
