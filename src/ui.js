export const chapters = [
  {
    title: ['Christmas', 'Eve'], numeral: 'I',
    play: 'Blow the whistle',
    invitation: '让小火车鸣笛',
    actions: ['Light the windows', 'Dim the windows'],
  },
  {
    title: ['Winter', 'Market'], numeral: 'II',
    play: 'Play the star chimes',
    invitation: '弹一串星光',
    actions: ['Ring the market bell', 'Dim the garland'],
  },
  {
    title: ['Reindeer', 'Forest'], numeral: 'III',
    play: 'Call the trout',
    invitation: '唤小鱼跃出水面',
    actions: ['Light the lanterns', 'Dim the lanterns'],
  },
  {
    title: ['Santa’s', 'Workshop'], numeral: 'IV',
    play: 'Wind the toys',
    invitation: '给玩具上发条',
    actions: ['Wind the workshop', 'Rest the workshop'],
  },
  {
    title: ['Christmas', 'Morning'], numeral: 'V',
    play: 'Wish on the star',
    invitation: '向树顶的星星许愿',
    actions: ['Light the tree', 'Dim the tree'],
  },
];

export function setupUI({ onSeek, onGo, onReset, onSound, onAction, onDoor }) {
  const byId = id => document.getElementById(id);
  const slider = byId('scrub');
  const rail = slider.parentElement;
  const action = byId('activate');
  const play = byId('scene-play');
  const door = byId('door');
  const title = byId('chapter-title');
  const heading = title.closest('.chapter');
  const number = byId('leaf-number').querySelector('b');
  const previous = byId('prev');
  const next = byId('next');
  const sound = byId('sound');
  const chapterNumber = byId('chapter-number');
  const announcement = byId('announcement');
  const actionText = action.querySelector('span');
  let activeIndex = -1;
  let lastActivation = null;
  let displayedPosition = -1;
  let soundOn = false;
  let scrubbing = false;

  function update(position, activated = []) {
    const limited = Math.max(0, Math.min(chapters.length - 1, position));
    const index = Math.round(limited);
    const chapter = chapters[index];
    const chapterChanged = activeIndex !== index;
    if (chapterChanged) {
      activeIndex = index;
      door.hidden=index!==0;
      chapterNumber.textContent = 'Chapter ' + chapter.numeral;
      const emphasis = document.createElement('em');
      emphasis.textContent = chapter.title[1];
      title.replaceChildren(document.createTextNode(chapter.title[0] + ' '), emphasis);
      number.textContent = String(index + 1).padStart(2, '0');
      const label = 'Chapter ' + (index + 1) + ' of 5, ' + chapter.title.join(' ');
      slider.setAttribute('aria-valuetext', label);
      announcement.textContent = label;
    }
    play.querySelector('span').textContent=document.body.classList.contains('sent-book')?chapter.invitation:chapter.play;
    if (displayedPosition !== limited) {
      displayedPosition = limited;
      if (!scrubbing) slider.value = String(limited);
      rail.style.setProperty('--progress', (limited * 25) + '%');
      // Let the raised leaf pass through the title area between spreads.
      const turn = Math.min(1, Math.abs(index - limited) / .24);
      heading.style.opacity = String(1 - turn * turn * (3 - 2 * turn));
      const first = limited < .001;
      const prevLabel = first ? '回到封面' : '上一章';
      previous.disabled = first && byId('replay-intro').disabled;
      previous.title = prevLabel;
      previous.setAttribute('aria-label',prevLabel);
      next.disabled = limited > chapters.length - 1.001;
      action.disabled = Math.abs(index - limited) > .025;
      play.disabled = index !== limited;
      door.disabled=limited>.025;
    }
    const lit = Array.isArray(activated) ? Boolean(activated[index]) : Boolean(activated);
    if (lastActivation !== lit || chapterChanged) {
      lastActivation = lit;
      action.setAttribute('aria-pressed', String(lit));
      actionText.textContent = chapter.actions[Number(lit)];
    }
  }

  function step(direction) {
    if(direction<0 && displayedPosition<.001){
      byId('replay-intro').click();
      return;
    }
    const nextIndex = direction > 0 ? Math.floor(displayedPosition + .001) + 1 : Math.ceil(displayedPosition - .001) - 1;
    onGo(Math.max(0, Math.min(chapters.length - 1, nextIndex)));
  }

  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  action.addEventListener('click', () => onAction(activeIndex));
  door.addEventListener('click',onDoor);
  byId('reset').addEventListener('click', () => onReset());
  sound.addEventListener('click', () => {
    soundOn = !soundOn;
    const label = soundOn ? 'Turn sound off' : 'Turn sound on';
    sound.setAttribute('aria-label', label);
    sound.title = label;
    sound.setAttribute('aria-pressed', String(soundOn));
    sound.querySelector('use').setAttribute('href', soundOn ? '#sound-on' : '#sound-off');
    sound.querySelector('span').textContent = soundOn ? 'Sound on' : 'Sound off';
    onSound(soundOn);
  });

  slider.addEventListener('pointerdown', () => { scrubbing = true; });
  slider.addEventListener('pointerup', () => { scrubbing = false; });
  slider.addEventListener('pointercancel', () => {
    scrubbing = false;
    onGo(Math.round(Number(slider.value)));
  });
  slider.addEventListener('input', () => onSeek(Number(slider.value)));
  slider.addEventListener('change', () => {
    scrubbing = false;
    onGo(Math.round(Number(slider.value)));
  });
  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.target.closest('dialog')) return;
    if (event.target.isContentEditable || event.target.matches('textarea, select, input:not([type="range"])')) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowLeft' ? -1 : 1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      onGo(event.key === 'Home' ? 0 : chapters.length - 1);
    }
  });
  update(0);
  return { update, get isScrubbing(){return scrubbing;}, setDoor(open){
    door.querySelector('span').textContent=open?'Close the door':'Open the door';
    door.setAttribute('aria-pressed',String(open));
  }, ready() { document.body.classList.add('atlas-ready'); } };
}
