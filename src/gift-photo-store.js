const storeName = 'photos';
const maxEdge = 1500;

// Resolve only after commit. A failed replacement must leave the old photo intact.
async function withPhotos(mode, operation) {
  let db;
  try {
    db = await new Promise((resolve, reject) => {
      const req = indexedDB.open('christmas-folded-atlas.photos', 1);
      req.onupgradeneeded = () => req.result.createObjectStore(storeName);
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, mode);
      const result = operation(tx.objectStore(storeName));
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(tx.error);
    });
  } catch (error) {
    if (error?.name === 'QuotaExceededError') throw new Error('Local storage is full. Free some space and try again.');
    throw new Error('Photo storage is unavailable. Allow site storage and try again.');
  } finally {
    db?.close();
  }
}

export async function readPhotos() {
  return withPhotos('readonly', store => {
    const photos = new Map();
    const req = store.openCursor();
    req.onsuccess = () => {
      const cursor = req.result;
      if (!cursor) return;
      photos.set(cursor.key, cursor.value);
      cursor.continue();
    };
    return photos;
  });
}

export async function printPhoto(file) {
  if (!(file instanceof Blob) || !file.size) throw new Error('Choose a JPEG, PNG or WebP photo.');
  if (file.size > 25 * 1024 * 1024) throw new Error('Choose a photo of 25 MB or less.');
  const image = new Image();
  let url;
  try {
    // Check the bytes even if a file picker supplies an empty or incorrect MIME type.
    const header = String.fromCharCode(...new Uint8Array(await file.slice(0, 12).arrayBuffer()));
    if (!header.startsWith('\xff\xd8\xff') && !header.startsWith('\x89PNG\r\n\x1a\n') &&
        !(header.startsWith('RIFF') && header.slice(8) === 'WEBP')) {
      throw new Error('Unsupported format');
    }
    url = URL.createObjectURL(file);
    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = reject;
      image.src = url;
    });
    // HTMLImageElement reports the oriented size and applies phone EXIF rotation on draw.
    const w = image.naturalWidth, h = image.naturalHeight;
    if (!w || !h || w * h > 64e6) throw new Error('Invalid dimensions');
    const scale = Math.min(1, maxEdge / Math.max(w, h));
    const paper = document.createElement('canvas');
    paper.width = Math.max(1, Math.round(w * scale));
    paper.height = Math.max(1, Math.round(h * scale));
    const ctx = paper.getContext('2d', {alpha:false});
    ctx.fillStyle = '#fff8e9';
    ctx.fillRect(0, 0, paper.width, paper.height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, paper.width, paper.height);
    const jpeg = await new Promise(resolve => paper.toBlob(resolve, 'image/jpeg', .91));
    if (!jpeg) throw new Error('Encoding failed');
    return jpeg;
  } catch {
    throw new Error('Choose a readable JPEG, PNG or WebP photo up to 64 megapixels.');
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
}

export async function savePhoto(key, file) {
  const blob = await printPhoto(file);
  await withPhotos('readwrite', store => { store.put(blob, key); });
  return blob;
}

export async function removePhoto(key) {
  await withPhotos('readwrite', store => { store.delete(key); });
}
