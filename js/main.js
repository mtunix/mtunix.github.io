import { Picture } from './picture.js';

// Wide screens show one project at a time, all others a scrolling page.
// Keep this condition the same as in style.css.
const wideLayout = matchMedia('(min-width: 900px) and (min-height: 560px)');

const STEPS = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 };

const projects = [...document.querySelectorAll('.project')].map(element => {
  const figure = element.querySelector('figure');
  return {
    element,
    hash: `#${element.id}`,
    link: element.querySelector('.project-link'),
    firstTarget: element.querySelector('.links a').href,
    picture: figure && new Picture(figure),
  };
});
const pictures = projects.map(project => project.picture).filter(Boolean);

let selected;

function select(project) {
  if (project === selected) return;

  selected?.element.classList.remove('selected');
  selected?.link.removeAttribute('aria-current');
  selected = project;
  selected.element.classList.add('selected');
  selected.link.setAttribute('aria-current', 'true');

  if (wideLayout.matches) selected.picture?.play();
}

function selectFromAddress() {
  select(projects.find(project => project.hash === location.hash) ?? projects[0]);
}

function selectNeighbour(step) {
  const index = projects.indexOf(selected) + step;
  select(projects.at(index % projects.length));
  history.replaceState(null, '', selected.hash);
  selected.link.focus();
}

function handleKey(event) {
  const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
  if (hasModifier || !wideLayout.matches) return;

  const step = STEPS[event.key];
  const isOnSelection = event.target === document.body || event.target === selected.link;

  if (step) {
    event.preventDefault();
    selectNeighbour(step);
  } else if (event.key === 'Enter' && isOnSelection) {
    event.preventDefault();
    location.assign(selected.firstTarget);
  }
}

// On the scrolling page, each picture develops once, when it reaches the middle of the screen.
function playWhenScrolledTo(project) {
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || wideLayout.matches) return;
    observer.disconnect();
    project.picture.play();
  }, { rootMargin: '-45% 0px' });
  observer.observe(project.element.querySelector('figure'));
}

projects.filter(project => project.picture).forEach(playWhenScrolledTo);
wideLayout.addEventListener('change', () => pictures.forEach(picture => picture.showReal()));
addEventListener('hashchange', selectFromAddress);
addEventListener('keydown', handleKey);
selectFromAddress();
