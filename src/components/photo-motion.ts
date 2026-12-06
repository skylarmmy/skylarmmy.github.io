export function createPhotoMotion(video: HTMLVideoElement) {
  let active: HTMLButtonElement | undefined;
  let request = 0;

  function stop() {
    if (!active) return;
    request++;
    active.setAttribute('aria-pressed', 'false');
    active = undefined;
    video.hidden = true;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }

  function play(source: string, button: HTMLButtonElement) {
    stop();
    active = button;
    const current = ++request;
    button.setAttribute('aria-pressed', 'true');
    video.src = source;
    void video.play().catch(() => {
      if (current === request) stop();
    });
  }

  video.muted = true;
  video.addEventListener('playing', () => { if (active) video.hidden = false; });
  video.addEventListener('ended', stop);
  video.addEventListener('error', stop);

  return { play, stop, isActive: (button: HTMLButtonElement) => active === button };
}
