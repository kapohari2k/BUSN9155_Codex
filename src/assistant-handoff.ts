import { track } from './analytics';

// Fixed scope categories only. Never echo arbitrary URL text into the page or analytics.
export function initAssistantHandoff(): void {
  const query = new URLSearchParams(location.search);
  const card = document.querySelector<HTMLElement>('#assistant-handoff');
  const field = document.querySelector<HTMLTextAreaElement>('#reason');
  if (query.get('from') !== 'assistant' || !card || !field) return;
  const fits: Record<string, string> = { strong_fit: 'Strong Fit', needs_human_review: 'Needs Human Review', out_of_scope: 'Out of Scope' };
  const issues: Record<string, string> = { suburb_mismatch: 'Website and quote form suburb lists need checking.', audit_deliverables: 'Confirm audit deliverables and publishing handover.', scope_clarification: 'Owner clarification is required before any work.', website_audit: 'Review the agreed website pages and enquiry journey.' };
  const publishers: Record<string, string> = { owner: 'Owner publishes approved changes.', web_contact: 'Web contact publishes owner-approved changes.', to_confirm: 'Confirm who will publish approved changes.' };
  const allowedSuburbs: Record<string, string> = { maylands: 'Maylands', bayswater: 'Bayswater', morley: 'Morley', inglewood: 'Inglewood', perth: 'Perth' };
  const rawFit = query.get('fit') || '';
  const fit = Object.hasOwn(fits, rawFit) ? rawFit : 'needs_human_review';
  const issue = query.get('issue') || '';
  const publisher = query.get('publisher') || '';
  const suburbTokens = (query.get('suburbs') || '').toLowerCase().split('_');
  const suburbs = [...new Set(suburbTokens.filter(s => Object.hasOwn(allowedSuburbs, s)))].map(s => allowedSuburbs[s]);
  const brief = [
    'Fit verdict: ' + fits[fit],
    'Priority issue: ' + (Object.hasOwn(issues, issue) ? issues[issue] : issues.scope_clarification),
    'Suburbs to verify: ' + (suburbs.join(', ') || 'Confirm current service suburbs with the owner.'),
    'Publishing responsibility: ' + (Object.hasOwn(publishers, publisher) ? publishers[publisher] : publishers.to_confirm),
  ].join('\n');
  card.querySelector('#assistant-handoff-brief')!.textContent = brief;
  card.hidden = false;
  if (!field.value) field.value = brief;
  // Importing a draft is not a visitor starting or submitting the form.
  let measured = false;
  document.addEventListener('local-lift:analytics-allowed', () => {
    if (measured) return;
    measured = true;
    track('assistant_handoff_view', { fit_status: fit as 'strong_fit' | 'needs_human_review' | 'out_of_scope' });
  });
}
