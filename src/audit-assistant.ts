import './audit-assistant.css';

const assistant = document.querySelector<HTMLDetailsElement>('#audit-assistant');
const embed = document.querySelector<HTMLTemplateElement>('#audit-assistant-embed');

if (assistant && embed) {
  assistant.addEventListener('toggle', () => {
    if (assistant.open && embed.isConnected) {
      embed.replaceWith(embed.content.cloneNode(true));
    }
  });
}
