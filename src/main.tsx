import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './i18n/config';
import { registerSW } from 'virtual:pwa-register';

// Auto-update logic: immediately reload if new version is detected
const updateSW = registerSW({
  onNeedRefresh() {
    if (confirm('تحديث جديد متاح! هل تريد إعادة تحميل التطبيق؟\n\n新版本已准备就绪。是否刷新以更新？\n\nA new version is available. Reload to update?')) {
      updateSW(true);
    }
  },
  onOfflineReady() {},
});

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
