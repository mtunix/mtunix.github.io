// Counts clicks on links to other pages with GoatCounter, for example as "reapertino website".
// The visit itself is counted by GoatCounter's own script. If that is blocked, nothing happens here.
function countClick(event) {
  const link = event.target.closest('.links a, footer a');
  if (!link) return;

  const project = link.closest('.project')?.id ?? 'footer';
  const name = `${project} ${link.textContent.trim().toLowerCase()}`;
  window.goatcounter?.count?.({ event: true, path: name, title: name });
}

document.addEventListener('click', countClick);
document.addEventListener('auxclick', event => {
  const isMiddleClick = event.button === 1;
  if (isMiddleClick) countClick(event);
});
