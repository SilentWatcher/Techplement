import { useCallback, useEffect, useRef, useState } from 'react'

const TRACK_SRC = '/audio/track.mp3'

export default function MusicPlayer() {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)
  const [unavailable, setUnavailable] = useState(false)

  useEffect(() => {
    const audio = audioRef.current
    if (audio) audio.volume = 0.45
  }, [])

  const toggle = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return

    if (audio.paused) {
      // Must be called directly from the user gesture (iOS/Safari policy).
      audio.play().catch(() => setPlaying(false))
    } else {
      audio.pause()
    }
  }, [])

  const handleKey = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      toggle()
    }
  }

  return (
    <div className="music-player" aria-label="Background music player">
      {/* preload="none": no bytes downloaded until the visitor presses play. */}
      <audio
        ref={audioRef}
        src={TRACK_SRC}
        preload="none"
        loop
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onError={() => {
          setPlaying(false)
          setUnavailable(true)
        }}
      />
      <div
        className={`music-disk ${playing ? 'is-spinning' : ''}`}
        onClick={toggle}
        onKeyDown={handleKey}
        role="button"
        tabIndex={0}
        aria-pressed={playing}
        aria-label={playing ? 'Pause music' : 'Play music'}
      >
        <div className="music-disk__vinyl" aria-hidden="true" />
        <div className="music-disk__label" aria-hidden="true">
          {playing ? '❚❚' : '▶'}
        </div>
      </div>
      <span className="music-player__tooltip">
        {unavailable ? 'Track unavailable' : playing ? 'Playing track' : 'Play track'}
      </span>
    </div>
  )
}
