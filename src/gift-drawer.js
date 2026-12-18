import { createPhotoGifts } from './gift-photos.js';

export function createGiftUI({onOpen,parcels,onPhotoChange}) {
  const byId = id => document.getElementById(id);
  const entry = byId('gift-collection');
  const counter = byId('gift-counter');
  const openNext = byId('open-present');
  const receipt = byId('gift-receipt');
  const notice = byId('gift-notice');
  const photoButton = byId('receipt-photo');
  const photos = createPhotoGifts(parcels, onOpen, onPhotoChange);
  const drawer = byId('keepsake-drawer');
  const list = byId('keepsake-list');
  const empty = byId('keepsake-empty');
  const tally = byId('keepsake-tally');
  const announce = byId('gift-announcement');
  const cards = new Map();
  let nextParcel, receiptParcel, lastOpened, timeout;
  let state = null, lastCount = -1, lastTotal = -1;

  function update({chapter, settled, parcels, collected}) {
    if (state && state.chapter === chapter && state.settled === settled &&
        state.parcels === parcels && state.collected === collected &&
        lastCount === collected.size && lastTotal === parcels.length) return;
    if (state && (!settled || state.chapter !== chapter)) {
      dismissReceipt();
      lastOpened = undefined;
    }
    state = {chapter, settled, parcels, collected};
    lastCount = collected.size;
    lastTotal = parcels.length;
    const here = parcels.filter(parcel => parcel.chapter === chapter);
    nextParcel = here.find(parcel => !collected.has(parcel.key));
    openNext.hidden = !here.length;
    openNext.disabled = !settled || !nextParcel;
    byId('photo-gifts').disabled = !settled;
    openNext.querySelector('span').textContent = nextParcel ? 'Open a present' : 'Presents opened';
    const count = parcels.reduce((sum, parcel) => sum + Number(collected.has(parcel.key)), 0);
    entry.hidden = !parcels.length;
    counter.textContent = count + '/' + parcels.length;
    const label = 'View keepsakes, ' + count + ' of ' + parcels.length + ' presents opened';
    entry.setAttribute('aria-label', label);
    entry.title = label;
    tally.textContent = count + ' of ' + parcels.length + ' presents opened';
    if (drawer.open) fillAlbum();
  }

  function fillAlbum() {
    if (!state) return;
    const groups = new Map();
    for (const parcel of state.parcels) {
      if (!state.collected.has(parcel.key)) continue;
      const group = groups.get(parcel.gift.id);
      if (group) group.count++;
      else groups.set(parcel.gift.id, {gift:parcel.gift, count:1});
    }
    const fragment = document.createDocumentFragment();
    cards.clear();
    for (const {gift,count} of groups.values()) {
      const card = document.createElement('li');
      const picture = document.createElement('img');
      picture.src = gift.image;
      picture.alt = '';
      const name = document.createElement('span');
      name.textContent = gift.name;
      card.append(picture, name);
      if (count > 1) {
        const copies = document.createElement('small');
        copies.textContent = '×' + count;
        copies.setAttribute('aria-label', count + ' collected');
        card.append(copies);
      }
      cards.set(gift.id, card);
      fragment.append(card);
    }
    list.replaceChildren(fragment);
    empty.hidden = groups.size > 0;
  }

  function dismissReceipt() {
    clearTimeout(timeout);
    notice.hidden = receipt.hidden = true;
    receiptParcel = undefined;
  }

  function reveal(parcel, alreadyOwned = false) {
    if (!state || parcel.chapter !== state.chapter || !state.settled) return;
    clearTimeout(timeout);
    announce.textContent = alreadyOwned ? parcel.gift.name + ' is in your keepsakes.' :
      'You received ' + parcel.gift.name + '. Added to your keepsakes.';
    if (drawer.open) {
      fillAlbum();
      return;
    }
    lastOpened = receiptParcel = parcel;
    photoButton.querySelector('span').textContent = parcel.photo ? 'View photo' : 'Add photo';
    receipt.querySelector('small').textContent = alreadyOwned ? 'In your keepsakes' : 'Added to keepsakes';
    receipt.querySelector('strong').textContent = parcel.gift.name;
    receipt.querySelector('img').src = parcel.gift.image;
    receipt.setAttribute('aria-label', 'View ' + parcel.gift.name + ' in your keepsakes');
    notice.hidden = receipt.hidden = false;
    timeout = setTimeout(() => {
      if (!notice.contains(document.activeElement)) dismissReceipt();
    }, 6500);
  }

  function showAlbum(highlight) {
    fillAlbum();
    dismissReceipt();
    drawer.showModal();
    const selected = cards.get(highlight);
    if (selected) {
      selected.classList.add('just-found');
      selected.scrollIntoView({block:'nearest'});
    } else drawer.scrollTop = 0;
  }

  entry.addEventListener('click', () => showAlbum());
  function showPhotos(target) {
    const here=state.parcels.filter(p=>p.chapter===state.chapter);
    const p=target??lastOpened??here.find(box=>box.photo)??nextParcel??here[0];
    if(drawer.open)drawer.close();
    dismissReceipt();
    photos.show(p);
  }
  photoButton.addEventListener('click',()=>showPhotos(receiptParcel));
  for(const id of ['photo-gifts','album-photos'])byId(id).addEventListener('click',()=>showPhotos());
  receipt.addEventListener('click', () => showAlbum(receiptParcel?.gift.id));
  openNext.addEventListener('click', () => {
    if (state?.settled && nextParcel) onOpen(nextParcel.key);
  });
  byId('keepsake-close').addEventListener('click', () => drawer.close());
  drawer.addEventListener('close', () => {
    if(!byId('photo-drawer').open)entry.focus({preventScroll:true});
  });
  drawer.addEventListener('click', event => {
    if (event.target !== drawer) return;
    const box = drawer.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) drawer.close();
  });
  // The reader binds these keys at document level. Let them scroll the modal.
  drawer.addEventListener('keydown', event => {
    if (['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) event.stopPropagation();
  });
  return {update,reveal,dismissReceipt,loaded:photos.loaded,inspect(parcel){
    if(parcel.photo)showPhotos(parcel);else showAlbum(parcel.gift.id);
  }};
}
