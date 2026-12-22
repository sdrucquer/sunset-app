// Photos on the phone: making them smaller, and keeping the ones for "Just me" spots.
const LONG_SIDE = 1400;
export const MAX_MINE_PHOTOS = 6;

/** Redraws the photo smaller. This also drops the location and other details stored in the original. */
export async function shrink(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, LONG_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.65, 0.5]) {
      const data = canvas.toDataURL("image/jpeg", quality);
      if (data.length < 1_350_000) return data;
    }
    return canvas.toDataURL("image/jpeg", 0.35);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function store(mode: IDBTransactionMode): Promise<IDBObjectStore> {
  return new Promise((yes, no) => {
    const open = indexedDB.open("sunset", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("photos");
    open.onsuccess = () => {
      const tx = open.result.transaction("photos", mode);
      tx.oncomplete = () => open.result.close();
      yes(tx.objectStore("photos"));
    };
    open.onerror = () => no(open.error);
  });
}
const done = <T,>(r: IDBRequest<T>) => new Promise<T>((yes, no) => {
  r.onsuccess = () => yes(r.result);
  r.onerror = () => no(r.error);
});

/** Photos of a "Just me" spot, newest first. They never leave the phone unless the spot goes into a shared list. */
export async function minePhotos(id: string): Promise<string[]> {
  try {
    return (await done<string[] | undefined>((await store("readonly")).get(id))) ?? [];
  } catch {
    return [];
  }
}

export async function setMinePhotos(id: string, photos: string[]): Promise<void> {
  const s = await store("readwrite");
  if (photos.length) await done(s.put(photos, id));
  else await done(s.delete(id));
  window.dispatchEvent(new CustomEvent("mine-photos", { detail: id }));
}

export function deviceId(): string {
  try {
    const id = localStorage.getItem("device-id") ?? crypto.randomUUID();
    localStorage.setItem("device-id", id);
    return id;
  } catch {
    return "";
  }
}

/** Puts a photo or review up. Returns an error to show, or null. */
export async function sendPost(post: { spotId: string; photo?: string; rating?: string; words?: string; name?: string }): Promise<string | null> {
  const res = await fetch("/api/posts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...post, deviceId: deviceId(), photo: post.photo ? post.photo.split(",")[1] : undefined }) }).catch(() => null);
  if (res?.ok) return null;
  return res ? (((await res.json().catch(() => ({}))) as { error?: string }).error ?? "Couldn't save that. Try again in a minute.") : "No connection. Try again when you have signal.";
}
