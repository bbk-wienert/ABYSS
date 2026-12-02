import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/app/App';
import { bootstrapContent } from '@/app/contentBootstrap';
import { createErrorReportChannel, installGlobalErrorHandlers } from '@/app/globalErrorHandlers';
import { contentBundle } from '@/data';
import '@/ui/styles/global.css';

// Order (docs/TECHNICAL_ARCHITECTURE.md, 5.1): global error handlers → content → render.
const errorReports = createErrorReportChannel();
installGlobalErrorHandlers(errorReports.report);

const content = bootstrapContent(contentBundle);

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('index.html is missing the #root element');
}

createRoot(rootElement).render(
  <StrictMode>
    <App content={content} errorReports={errorReports} />
  </StrictMode>,
);
