import { escapeHtml } from '../../shared/html.js';
import type { DataHandlingPolicy } from './domain/data-handling-policy.js';
import { renderInterviewShell } from './interview-view.js';

export function renderDataHandlingPolicy(policy: DataHandlingPolicy): string {
  const sections = policy.sections.map((section) => `
    <section>
      <h2>${escapeHtml(section.heading)}</h2>
      <p class="interview-lead">${escapeHtml(section.body)}</p>
    </section>`).join('');
  const body = `<div class="interview-copy">
    <h1>${escapeHtml(policy.title)}</h1>
    ${sections}
  </div>`;
  return renderInterviewShell({ title: policy.title, body });
}
