import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'virtual:poster-css.css';
import { LiveStage } from './LiveStage';
import { PlaybillRail } from './PlaybillRail';
import { ReusePanel } from './ReusePanel';

const stageRoot = document.getElementById('live-stage-root');
if (stageRoot) {
  createRoot(stageRoot).render(
    <StrictMode>
      <LiveStage />
    </StrictMode>,
  );
}

const playbillRoot = document.getElementById('playbill-root');
if (playbillRoot) {
  createRoot(playbillRoot).render(
    <StrictMode>
      <PlaybillRail />
    </StrictMode>,
  );
}

const reuseRoot = document.getElementById('reuse-panel-root');
if (reuseRoot) {
  createRoot(reuseRoot).render(
    <StrictMode>
      <ReusePanel />
    </StrictMode>,
  );
}
