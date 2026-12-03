"use client";

import { AlertCircle, ArrowLeft, ArrowRight, GripVertical, ImageOff, ImagePlus, Link2, Pencil, RotateCw, Star, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { createPortal } from "react-dom";
import { Dialog } from "@/components/workspace/dialog";

/**
 * The one photo picker for every staff form. Staff drop or choose photos, or paste a link that Palace copies. Each photo is
 * resized to WebP on upload, then sent with the form as hidden fields ({urlField} and {altField}, in order).
 *
 * - gallery: up to `max` photos; the first is the main one, tiles can be dragged (or moved with buttons) into order.
 * - banner and round: one photo, previewed in the shape shoppers see (a wide collection banner, a round category photo).
 *
 * Alt text starts as the name typed in the form's `altFrom` field and can be edited; the form won't submit while a photo is
 * uploading, failed, missing alt text, or (when required) missing.
 */
type Shape = "gallery" | "banner" | "round";
type Photo = { id: number; url: string; alt: string; state: "ready" | "uploading" | "error"; progress: number; preview?: string; error?: string };
type Source = File | string;

/** A pasted link, tidied: links never contain spaces, so any a wrapped copy picked up are dropped, with quotes or <> around it. */
const cleanLink = (value: string) => value.replace(/\s+/g, "").replace(/^[<"']+|[>"']+$/g, "");
const isLink = (value: string) => /^https:\/\/[^/\s]+\.[^/\s]+/i.test(cleanLink(value));
const kinds: Record<Shape, string> = { gallery: "product", banner: "banner", round: "category" };
const accepted = ["image/jpeg", "image/png", "image/webp"];
const maxBytes = 10 * 1024 * 1024;

export function ImagePicker({ shape = "gallery", max = shape === "gallery" ? 8 : 1, urlField = "image", altField = "alt", initial = [],
  required = false, altFrom = "name", label = "Photo" }: {
  shape?: Shape; max?: number; urlField?: string; altField?: string; initial?: { url: string; alt: string }[];
  required?: boolean; altFrom?: string; label?: string;
}) {
  const nextId = useRef(initial.length);
  const [photos, setPhotos] = useState<Photo[]>(() => initial.filter((p) => p.url).map((p, id) => ({ ...p, id, state: "ready", progress: 100 })));
  const sources = useRef(new Map<number, Source>());
  const [editing, setEditing] = useState<number | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [link, setLink] = useState("");
  const [problem, setProblem] = useState("");
  const [removed, setRemoved] = useState<{ photo: Photo; index: number } | null>(null);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dropActive, setDropActive] = useState(false);
  const [broken, setBroken] = useState(new Set<number>());
  const root = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const latest = useRef(photos);
  latest.current = photos;
  const single = max === 1;
  const hintId = useId();
  const linkFormId = useId(), altFormId = useId();
  const [linkError, setLinkError] = useState("");
  // Where the dialogs render: the workspace shell, outside this form. Known only after the first render in the browser.
  const [host, setHost] = useState<Element | null>(null);
  useEffect(() => setHost(root.current?.closest(".ws-app") ?? document.body), []);

  const update = (id: number, change: Partial<Photo>) => setPhotos((list) => list.map((p) => p.id === id ? { ...p, ...change } : p));

  /** Alt text to start from: the form's name field, with the photo number after the first. */
  const startingAlt = (index: number) => {
    const form = root.current?.closest("form");
    const name = (form?.elements.namedItem(altFrom) as HTMLInputElement | null)?.value.trim() ?? "";
    return name ? (index === 0 || single ? name : `${name}, photo ${index + 1}`) : "";
  };

  /** Sends one file or link to the upload route, reporting progress, and fills in the stored address or the reason it failed. */
  function send(id: number, source: Source) {
    sources.current.set(id, source);
    update(id, { state: "uploading", progress: 0, error: undefined });
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/staff/media");
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => { if (e.lengthComputable) update(id, { progress: Math.round((e.loaded / e.total) * 90) }); };
    xhr.onload = () => {
      const body = xhr.response as { url?: string; error?: string } | null;
      if (xhr.status === 200 && body?.url) {
        update(id, { state: "ready", url: body.url, progress: 100 });
        sources.current.delete(id);
      } else {
        // A photo refused for its size or type (400) fails the same way again, so only other failures offer Retry.
        if (xhr.status === 400) sources.current.delete(id);
        update(id, { state: "error", error: body?.error ?? "The photo couldn't be uploaded. Try again." });
      }
    };
    xhr.onerror = () => update(id, { state: "error", error: "The connection dropped. Try again." });
    if (typeof source === "string") {
      xhr.setRequestHeader("Content-Type", "application/json");
      xhr.send(JSON.stringify({ url: source, kind: kinds[shape] }));
    } else {
      const body = new FormData();
      body.append("file", source);
      body.append("kind", kinds[shape]);
      xhr.send(body);
    }
  }

  /** Adds new photos (files or a link) in the free slots; in a single-photo picker the new one replaces the old. */
  function add(items: Source[]) {
    setProblem("");
    const current = single ? [] : latest.current;
    const room = max - current.length;
    if (room <= 0) return setProblem(`You can add up to ${max} photos. Remove one to add another.`);
    if (items.length > room) setProblem(`Only ${room} more ${room === 1 ? "photo fits" : "photos fit"}; the rest were left out.`);
    const added: Photo[] = items.slice(0, room).map((item, i) => {
      const id = nextId.current++;
      const alt = startingAlt(current.length + i);
      if (typeof item !== "string" && !accepted.includes(item.type)) {
        return { id, url: "", alt, state: "error", progress: 0, error: `${item.name} isn't a JPG, PNG or WebP photo.` };
      }
      if (typeof item !== "string" && item.size > maxBytes) {
        return { id, url: "", alt, state: "error", progress: 0, error: `${item.name} is larger than 10 MB.` };
      }
      return { id, url: "", alt, state: "uploading", progress: 0, preview: typeof item === "string" ? item : URL.createObjectURL(item) };
    });
    setPhotos(single ? added : [...current, ...added]);
    added.forEach((photo, i) => { if (photo.state === "uploading") send(photo.id, items[i]); });
  }

  function remove(id: number) {
    const index = latest.current.findIndex((p) => p.id === id);
    if (index < 0) return;
    const photo = latest.current[index];
    setPhotos((list) => list.filter((p) => p.id !== id));
    setEditing(null);
    if (photo.state === "ready") setRemoved({ photo, index });
  }

  function move(id: number, to: number) {
    setPhotos((list) => {
      const from = list.findIndex((p) => p.id === id);
      if (from < 0 || to < 0 || to >= list.length) return list;
      const next = [...list];
      next.splice(to, 0, next.splice(from, 1)[0]);
      return next;
    });
  }

  // A message about the photos clears once they change, except the note about photos that didn't fit.
  useEffect(() => {
    setProblem((message) => message.startsWith("Only") || message.startsWith("You can add") ? message : "");
  }, [photos]);

  // Undo stays on offer for a few seconds after a photo is removed.
  useEffect(() => {
    if (!removed) return;
    const timer = setTimeout(() => setRemoved(null), 8000);
    return () => clearTimeout(timer);
  }, [removed]);

  // Checks before the form is sent. Runs first (capture), and stops the submission when a photo isn't ready.
  useEffect(() => {
    const form = root.current?.closest("form");
    if (!form) return;
    const check = (event: Event) => {
      const list = latest.current;
      const noAlt = list.filter((p) => p.state === "ready" && !p.alt.trim());
      const message = list.some((p) => p.state === "uploading") ? "Wait for the photos to finish uploading."
        : list.some((p) => p.state === "error") ? "Remove or retry the photos that didn't upload."
        : required && !list.some((p) => p.state === "ready") ? `Add a ${label.toLowerCase()}.`
        : noAlt.length ? `${noAlt.length === 1 ? "1 photo needs" : noAlt.length + " photos need"} alt text: describe ${noAlt.length === 1 ? "it" : "them"} for people who can't see ${noAlt.length === 1 ? "it" : "them"}.`
        : "";
      if (!message) return;
      event.preventDefault();
      event.stopPropagation();
      setProblem(message);
      if (noAlt.length && message.includes("alt text")) setEditing(noAlt[0].id);
      root.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    form.addEventListener("submit", check, true);
    return () => form.removeEventListener("submit", check, true);
  }, [required, label]);

  const isFileDrag = (e: DragEvent) => e.dataTransfer.types.includes("Files");
  const onDrop = (e: DragEvent) => {
    if (!isFileDrag(e)) return;
    e.preventDefault();
    setDropActive(false);
    add([...e.dataTransfer.files]);
  };
  const dropProps = {
    onDragOver: (e: DragEvent) => { if (isFileDrag(e)) { e.preventDefault(); setDropActive(true); } },
    onDragLeave: () => setDropActive(false),
    onDrop,
  };

  const ready = photos.filter((p) => p.state === "ready").length;
  const editingPhoto = photos.find((p) => p.id === editing);
  const editingIndex = photos.findIndex((p) => p.id === editing);
  const missingAlt = photos.filter((p) => p.state === "ready" && !p.alt.trim()).length;

  const dropzone = <div className={"ws-media-drop" + (dropActive ? " is-active" : "") + (!photos.length ? " is-empty" : single ? "" : photos.length === 1 ? " is-beside-main" : " is-compact")} {...dropProps}>
    <button type="button" className="ws-media-drop-main" onClick={() => fileInput.current?.click()} aria-describedby={hintId}>
      <ImagePlus aria-hidden /><strong>{single ? (photos.length ? "Drop a new photo" : "Drop a photo here") : photos.length > 1 ? "Add photos" : "Drop photos here"}</strong><span>or click to upload</span>
    </button>
    <span id={hintId} className="ws-media-drop-hint">JPG, PNG or WebP · up to 10 MB</span>
    <button type="button" className="ws-link ws-media-link-btn" onClick={() => { setLink(""); setLinkOpen(true); }}><Link2 aria-hidden />Add from URL</button>
  </div>;

  return <div ref={root} className={`ws-media ws-media--${shape}`}>
    <input ref={fileInput} type="file" accept={accepted.join(",")} multiple={!single} hidden
      onChange={(e) => { add([...(e.target.files ?? [])]); e.target.value = ""; }} />
    {photos.map((photo) => <input key={"u" + photo.id} type="hidden" name={urlField} value={photo.state === "ready" ? photo.url : ""} disabled={photo.state !== "ready"} />)}
    {photos.map((photo) => <input key={"a" + photo.id} type="hidden" name={altField} value={photo.alt} disabled={photo.state !== "ready"} />)}
    {single && !photos.some((p) => p.state === "ready") && <><input type="hidden" name={urlField} value="" /><input type="hidden" name={altField} value="" /></>}

    {!single && photos.length > 0 && <p className="ws-media-count">{ready} of {max} photos</p>}

    <div className="ws-media-grid">
      {photos.map((photo, index) => <div key={photo.id}
        className={"ws-media-tile" + (index === 0 && !single ? " is-main" : "") + (photo.state === "error" ? " is-error" : "") + (dragging === photo.id ? " is-dragging" : "")}
        draggable={!single && photo.state === "ready"}
        onDragStart={(e) => { setDragging(photo.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(photo.id)); }}
        onDragEnd={() => setDragging(null)}
        onDragOver={(e) => { if (dragging !== null) e.preventDefault(); else if (single && isFileDrag(e)) e.preventDefault(); }}
        onDrop={(e) => { if (dragging !== null) { e.preventDefault(); move(dragging, index); setDragging(null); } else if (single) onDrop(e); }}>
        <div className="ws-media-frame">
          {(photo.url || photo.preview) && !broken.has(photo.id) && <img src={photo.url || photo.preview} alt={photo.alt || "Photo without alt text"}
            onError={() => setBroken((set) => new Set(set).add(photo.id))} />}
          {broken.has(photo.id) && photo.state === "ready" && <div className="ws-media-failed ws-media-failed--soft"><ImageOff aria-hidden />
            <span>This photo can't be shown. Replace it with an upload.</span></div>}
          {photo.state === "uploading" && <div className="ws-media-progress" role="status">
            <span>Uploading… {photo.progress}%</span><i style={{ width: photo.progress + "%" }} /></div>}
          {photo.state === "error" && <div className="ws-media-failed" role="alert"><AlertCircle aria-hidden /><span>{photo.error}</span></div>}
          {index === 0 && !single && photo.state === "ready" && <span className="ws-media-badge"><Star aria-hidden />Main</span>}
          {photo.state === "ready" && !photo.alt.trim() && <span className="ws-media-badge ws-media-badge--warn">Needs alt text</span>}
        </div>
        <div className="ws-media-actions">
          {!single && photo.state === "ready" && <span className="ws-media-grip" aria-hidden data-tip="Drag to reorder"><GripVertical /></span>}
          {photo.state === "error" && sources.current.has(photo.id) && <button type="button" className="ws-icon-btn" data-tip="Retry" aria-label={`Retry photo ${index + 1}`}
            onClick={() => send(photo.id, sources.current.get(photo.id)!)}><RotateCw aria-hidden /></button>}
          {single && photo.state === "ready" && <button type="button" className="ws-btn ws-btn--small" onClick={() => fileInput.current?.click()}>Replace</button>}
          {photo.state === "ready" && <button type="button" className="ws-icon-btn" data-tip="Edit alt text" aria-label={`Edit ${single ? "photo" : "photo " + (index + 1)}`}
            onClick={() => setEditing(photo.id)}><Pencil aria-hidden /></button>}
          {photo.state !== "uploading" && <button type="button" className="ws-icon-btn" data-tip="Remove" aria-label={`Remove ${single ? "photo" : "photo " + (index + 1)}`}
            onClick={() => remove(photo.id)}><Trash2 aria-hidden /></button>}
        </div>
      </div>)}
      {(single ? !photos.length : photos.length < max) && dropzone}
    </div>
    {single && photos.length > 0 && <button type="button" className="ws-link ws-media-link-btn" onClick={() => { setLink(""); setLinkOpen(true); }}>
      <Link2 aria-hidden />Use a photo from a URL instead</button>}

    {(problem || missingAlt > 0) && <p className="ws-media-problem" role="alert"><AlertCircle aria-hidden />
      {problem || `${missingAlt === 1 ? "1 photo needs" : missingAlt + " photos need"} alt text.`}</p>}
    {removed && <p className="ws-media-undo" role="status">Photo removed.
      <button type="button" className="ws-link" onClick={() => {
        setPhotos((list) => { const next = [...list]; next.splice(Math.min(removed.index, next.length), 0, removed.photo); return single ? [removed.photo] : next.slice(0, max); });
        setRemoved(null);
      }}>Undo</button></p>}

    {/* The dialogs render outside the product form (still inside the workspace, for its styles), each with its own small form:
        Enter or a click there can never submit, or check the required fields of, the form behind. */}
    {host && createPortal(<>
      <Dialog open={linkOpen} onClose={() => { setLinkOpen(false); setLink(""); setLinkError(""); }} title="Add a photo from a URL" actions={<>
        <button type="button" className="ws-btn" onClick={() => setLinkOpen(false)}>Cancel</button>
        <button type="submit" form={linkFormId} className="ws-btn ws-btn--primary">Add photo</button>
      </>}>
        <form id={linkFormId} noValidate onSubmit={(e) => {
          e.preventDefault();
          if (!isLink(link)) return setLinkError(cleanLink(link).toLowerCase().startsWith("http://") ? "This link starts with http://. Use the https:// address of the photo." : "Paste a full link starting with https://");
          setLinkOpen(false);
          add([cleanLink(link)]);
        }}>
          <p className="ws-muted" style={{ marginTop: 0 }}>Paste the address of the photo itself (right-click the photo, then Copy image address). Palace keeps its own copy, so it won't break if the other site changes.</p>
          <label className="ws-field"><span className="ws-label">Photo URL</span>
            <input type="text" inputMode="url" value={link} placeholder="https://" spellCheck={false} autoComplete="off" autoFocus
              aria-invalid={!!linkError} onChange={(e) => { setLink(e.target.value); setLinkError(""); }}
              onPaste={(e) => { e.preventDefault(); setLink(cleanLink(e.clipboardData.getData("text"))); setLinkError(""); }} />
            {linkError && <span className="ws-hint" style={{ color: "var(--ws-critical)" }}>{linkError}</span>}</label>
          {isLink(link) && <div className="ws-media-link-preview"><img src={cleanLink(link)} alt="Preview of the pasted link" /></div>}
        </form>
      </Dialog>

      <Dialog open={!!editingPhoto} onClose={() => setEditing(null)} title={single ? label : editingIndex === 0 ? "Main photo" : `Photo ${editingIndex + 1}`} actions={<>
        <button type="button" className="ws-btn ws-btn--danger" onClick={() => editingPhoto && remove(editingPhoto.id)}><Trash2 aria-hidden />Remove</button>
        <button type="submit" form={altFormId} className="ws-btn ws-btn--primary">Done</button>
      </>}>
        {editingPhoto && <form id={altFormId} noValidate onSubmit={(e) => { e.preventDefault(); setEditing(null); }}>
          <div className={"ws-media-editor-preview ws-media-editor-preview--" + shape}><img src={editingPhoto.url} alt={editingPhoto.alt} /></div>
          <label className="ws-field"><span className="ws-label">Alt text<span className="ws-required" aria-hidden>*</span></span>
            <input value={editingPhoto.alt} maxLength={180} aria-required autoFocus onChange={(e) => update(editingPhoto.id, { alt: e.target.value })} />
            <span className="ws-hint">Describe the photo for people who can't see it, for example "22K gold ring with a coin motif, side view".</span></label>
          {!single && photos.length > 1 && <div className="ws-media-editor-order">
            <button type="button" className="ws-btn" disabled={editingIndex === 0} onClick={() => move(editingPhoto.id, 0)}><Star aria-hidden />Make main photo</button>
            <button type="button" className="ws-btn" disabled={editingIndex === 0} onClick={() => move(editingPhoto.id, editingIndex - 1)}><ArrowLeft aria-hidden />Move earlier</button>
            <button type="button" className="ws-btn" disabled={editingIndex === photos.length - 1} onClick={() => move(editingPhoto.id, editingIndex + 1)}><ArrowRight aria-hidden />Move later</button>
          </div>}
        </form>}
      </Dialog>
    </>, host)}
  </div>;
}
