import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Loading } from "../../components/ui";
import { backend } from "../../lib/backend";

/** Opens from a wish's Story tag. Plays the NGO's video, or says what goes here when a demo wish has none. */
export function VideoStory({ name, item, demo, videoKey, onClose }: { name: string; item: string; demo: boolean; videoKey?: string; onClose(): void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [url, setUrl] = useState<string | null | undefined>(videoKey ? undefined : null);

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  useEffect(() => {
    if (!videoKey) return;
    let current = true;
    backend.fileUrl(videoKey).then((found) => current && setUrl(found), () => current && setUrl(null));
    return () => {
      current = false;
    };
  }, [videoKey]);

  return (
    <dialog ref={ref} className="confirm story" aria-labelledby={id} onCancel={(event) => { event.preventDefault(); onClose(); }}>
      <p className="pay-mode">Video story</p>
      <h2 id={id}>{name}'s wish: {item}</h2>
      {url === undefined && <Loading />}
      {url && <video className="story-video" src={url} controls autoPlay onError={() => setUrl(null)} aria-label={`${name}'s video story`} />}
      {url === null && !demo && <p>This video couldn't be loaded. Please try again in a moment.</p>}
      {url === null && demo && (
        <>
          <div className="story-video story-empty" aria-hidden="true">
            <svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="var(--pine)" /><path d="M40 30l32 20-32 20z" fill="var(--snow)" /></svg>
          </div>
          <p>This is a demo wish, so there is no video here. When an NGO uploads a video story with a wish, donors watch it right here before they give.</p>
        </>
      )}
      <button type="button" className="button button-quiet" onClick={onClose}>Close</button>
    </dialog>
  );
}
