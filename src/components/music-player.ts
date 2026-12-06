import { formatAudioTime } from './audio-time';

export function initializeMusicPlayers() {
  let active: HTMLAudioElement | undefined;
  for (const recording of document.querySelectorAll<HTMLElement>('[data-music] [data-recording]')) {
    const title = recording.dataset.title!;
    const audio = recording.querySelector('audio')!;
    const controls = recording.querySelector<HTMLElement>('[data-controls]')!;
    const transport = recording.querySelector<HTMLButtonElement>('[data-transport]')!;
    const play = recording.querySelector<HTMLElement>('[data-play-label]')!;
    const pause = recording.querySelector<HTMLElement>('[data-pause-label]')!;
    const seek = recording.querySelector<HTMLInputElement>('[data-seek]')!;
    const elapsed = recording.querySelector<HTMLElement>('[data-elapsed]')!;
    const durationLabel = recording.querySelector<HTMLElement>('[data-duration-label]')!;
    const volume = recording.querySelector<HTMLInputElement>('[data-volume]')!;
    const volumeControl = recording.querySelector<HTMLElement>('[data-volume-control]')!;
    const error = recording.querySelector<HTMLElement>('[data-audio-error]')!;

    function updateTransport() {
      const playing = !audio.paused && !audio.ended;
      play.hidden = playing;
      pause.hidden = !playing;
      transport.setAttribute('aria-label', `${playing ? 'Pause' : 'Play'} ${title}`);
    }

    function updateTimeline() {
      const duration = Number.isFinite(audio.duration) ? audio.duration : Number(recording.dataset.duration);
      const current = formatAudioTime(audio.currentTime);
      const total = formatAudioTime(duration);
      seek.disabled = !Number.isFinite(duration) || duration <= 0;
      seek.max = seek.disabled ? '0' : String(duration);
      seek.value = String(audio.currentTime);
      seek.setAttribute('aria-valuetext', `${current} of ${total}`);
      elapsed.textContent = current;
      durationLabel.textContent = total;
    }

    function playbackError() {
      error.textContent = 'This recording could not be played.';
      updateTransport();
    }

    transport.addEventListener('click', () => {
      if (!audio.paused && !audio.ended) {
        audio.pause();
        return;
      }
      active?.pause();
      active = audio;
      error.textContent = '';
      void audio.play().catch((failure) => {
        if (failure.name !== 'AbortError') playbackError();
      });
    });
    for (const event of ['play', 'pause', 'ended']) audio.addEventListener(event, updateTransport);
    for (const event of ['loadedmetadata', 'durationchange', 'timeupdate']) audio.addEventListener(event, updateTimeline);
    audio.addEventListener('error', playbackError);
    seek.addEventListener('input', () => {
      audio.currentTime = seek.valueAsNumber;
      updateTimeline();
    });

    // Some mobile browsers reserve volume exclusively for system controls.
    audio.volume = 0.5;
    volumeControl.hidden = audio.volume !== 0.5;
    audio.volume = 1;
    volume.addEventListener('input', () => { audio.volume = volume.valueAsNumber; });
    audio.addEventListener('volumechange', () => { volume.value = String(audio.volume); });

    updateTimeline();
    controls.hidden = false;
    audio.hidden = true;
  }
}
