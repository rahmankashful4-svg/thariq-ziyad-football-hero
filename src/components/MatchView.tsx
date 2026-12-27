import { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, VolumeX, ArrowLeft, FastForward, Gamepad2 } from 'lucide-react';
import type {
  GearItem,
  MatchLaunchConfig,
  MatchResultSummary,
  PlayerCardData,
  StadiumData,
  TeamData,
} from '../types/game';
import { FootballEngine, type HudSnapshot } from '../game/FootballEngine';
import { soundEngine } from '../game/sound';

interface MatchViewProps {
  config: MatchLaunchConfig;
  homeTeam: TeamData;
  awayTeam: TeamData;
  stadium: StadiumData;
  squadPlayers: PlayerCardData[];
  equippedJersey: GearItem;
  equippedBoots: GearItem;
  soundEnabled: boolean;
  defaultShowTouch: boolean;
  onToggleSound: () => void;
  onMatchEnd: (summary: MatchResultSummary) => void;
  onExit: () => void;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function MatchView({
  config,
  homeTeam,
  awayTeam,
  stadium,
  squadPlayers,
  equippedJersey,
  equippedBoots,
  soundEnabled,
  defaultShowTouch,
  onToggleSound,
  onMatchEnd,
  onExit,
}: MatchViewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<FootballEngine | null>(null);
  const joyBaseRef = useRef<HTMLDivElement | null>(null);
  const joyKnobRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);

  const [showTouch, setShowTouch] = useState<boolean>(() => {
    if (defaultShowTouch) return true;
    if (typeof window === 'undefined') return false;
    return window.matchMedia('(pointer: coarse)').matches || window.innerWidth <= 900;
  });

  const [hud, setHud] = useState<HudSnapshot>({
    homeGoals: 0,
    awayGoals: 0,
    timeRemaining: config.durationSeconds,
    phase: 'kickoff',
    commentary: 'Memuatkan stadium 3D...',
    shotPower: 0,
    stamina: 100,
    activePlayerName: squadPlayers[0]?.shortName || 'THARIQ',
  });

  useEffect(() => {
    if (!hostRef.current) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const engine = new FootballEngine(hostRef.current, {
      config,
      homeTeam,
      awayTeam,
      stadium,
      squadPlayers,
      equippedJersey,
      equippedBoots,
      callbacks: {
        onHudUpdate: (snap) => setHud(snap),
        onMatchEnd: (summary) => onMatchEnd(summary),
      },
    });
    engineRef.current = engine;
    return () => {
      document.body.style.overflow = prevOverflow;
      engine.dispose();
      engineRef.current = null;
    };
    // Mount once per match session
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Touch joystick pointer handlers
  const updateJoystick = (clientX: number, clientY: number) => {
    const base = joyBaseRef.current;
    const knob = joyKnobRef.current;
    if (!base || !knob) return;
    const rect = base.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
    engineRef.current?.setJoystick(dx / maxR, dy / maxR);
  };

  const resetJoystick = () => {
    activePointerId.current = null;
    if (joyKnobRef.current) {
      joyKnobRef.current.style.transform = 'translate(-50%, -50%)';
    }
    engineRef.current?.setJoystick(0, 0);
  };

  const isPenalty = config.mode === 'penalty';
  const isTraining = config.mode === 'training';

  return (
    <div className="match-fullscreen">
      <div ref={hostRef} className="match-canvas-host" />

      {/* Top Broadcast Scoreboard */}
      <div className="match-hud-top">
        <div className="scoreboard">
          <div className="sb-team">
            <span className="sb-swatch" style={{ background: equippedJersey.color }} />
            <span>{homeTeam.shortName}</span>
          </div>
          <span className="sb-score">
            {hud.homeGoals} - {hud.awayGoals}
          </span>
          <div className="sb-team">
            <span>{awayTeam.shortName}</span>
            <span className="sb-swatch" style={{ background: awayTeam.primaryColor }} />
          </div>
          <span className="sb-clock">
            {isPenalty
              ? `P ${hud.penaltyRound ?? 1}/${hud.penaltyTotal ?? 5}`
              : isTraining
              ? 'LATIHAN'
              : formatClock(hud.timeRemaining)}
          </span>
        </div>

        <div className="match-hud-actions">
          <button
            className="icon-btn"
            style={{ background: 'rgba(6,15,11,0.85)' }}
            onClick={() => setShowTouch((v) => !v)}
            title="Papar/Sembunyi Kawalan Sentuh"
            type="button"
          >
            <Gamepad2 size={17} color={showTouch ? '#f5b82e' : '#9eb5aa'} />
          </button>
          <button
            className="icon-btn"
            style={{ background: 'rgba(6,15,11,0.85)' }}
            onClick={() => {
              soundEngine.setEnabled(!soundEnabled);
              onToggleSound();
            }}
            type="button"
          >
            {soundEnabled ? <Volume2 size={17} /> : <VolumeX size={17} />}
          </button>
          {isTraining && (
            <button
              className="btn-emerald"
              style={{ padding: '6px 12px', fontSize: '0.88rem' }}
              onClick={() => engineRef.current?.finishTrainingNow()}
              type="button"
            >
              SELESAI
            </button>
          )}
          <button
            id="btn-match-pause"
            className="icon-btn"
            style={{ background: 'rgba(6,15,11,0.85)' }}
            onClick={() => engineRef.current?.togglePause()}
            type="button"
          >
            {hud.phase === 'paused' ? <Play size={17} /> : <Pause size={17} />}
          </button>
        </div>
      </div>

      {/* Live Commentary Pill */}
      <div className="commentary-bar">
        {hud.activePlayerName} · {hud.commentary}
      </div>

      {/* Penalty Result Dots */}
      {isPenalty && hud.penaltyResults && (
        <div style={{ position: 'absolute', top: 100, left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: 8, zIndex: 10, pointerEvents: 'none' }}>
          {Array.from({ length: hud.penaltyTotal ?? 5 }).map((_, i) => {
            const res = hud.penaltyResults?.[i];
            return (
              <span
                key={i}
                style={{
                  width: 18,
                  height: 18,
                  borderRadius: '50%',
                  border: '2px solid #fff',
                  background: res === 'goal' ? '#22c55e' : res === 'miss' ? '#ef4444' : 'rgba(0,0,0,0.45)',
                }}
              />
            );
          })}
        </div>
      )}

      {/* Goal Banner */}
      {hud.phase === 'goal' && (
        <div className="goal-banner">
          <h1>GOOOL!</h1>
          <p>{hud.lastScorer} • {hud.homeGoals} - {hud.awayGoals}</p>
        </div>
      )}

      {/* Replay Skip Button */}
      {hud.phase === 'replay' && (
        <div style={{ position: 'absolute', top: 104, right: 16, zIndex: 16 }}>
          <button className="btn-primary" onClick={() => engineRef.current?.skipReplay()} type="button">
            <FastForward size={16} /> LANGKAU REPLAY
          </button>
        </div>
      )}

      {/* Shot Power Gauge */}
      {hud.shotPower > 0 && (
        <div className="power-bar-hud">
          <div className="power-bar-fill" style={{ width: `${hud.shotPower}%` }} />
        </div>
      )}

      {/* Virtual Touch Controls */}
      {showTouch && hud.phase !== 'paused' && (
        <div className="touch-layer">
          <div
            ref={joyBaseRef}
            className="joystick-base"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              activePointerId.current = e.pointerId;
              updateJoystick(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (activePointerId.current === e.pointerId) {
                updateJoystick(e.clientX, e.clientY);
              }
            }}
            onPointerUp={resetJoystick}
            onPointerCancel={resetJoystick}
          >
            <div ref={joyKnobRef} className="joystick-knob" />
          </div>

          <div className="action-pad">
            <button
              className="act-btn shoot"
              type="button"
              onPointerDown={() => engineRef.current?.startShootCharge()}
              onPointerUp={() => engineRef.current?.releaseShoot()}
              onPointerCancel={() => engineRef.current?.releaseShoot()}
            >
              SHOOT
            </button>
            <button
              className="act-btn pass"
              type="button"
              onPointerDown={() => engineRef.current?.triggerPass()}
              disabled={isPenalty}
            >
              PASS
            </button>
            <button
              className="act-btn sprint"
              type="button"
              onPointerDown={() => engineRef.current?.setSprint(true)}
              onPointerUp={() => engineRef.current?.setSprint(false)}
              onPointerCancel={() => engineRef.current?.setSprint(false)}
              disabled={isPenalty}
            >
              SPRINT
            </button>
            <button
              className="act-btn tackle"
              type="button"
              onPointerDown={() => engineRef.current?.triggerTackle()}
              disabled={isPenalty}
            >
              TACKLE
            </button>
            {!isPenalty && (
              <button
                className="act-btn switch"
                type="button"
                onPointerDown={() => engineRef.current?.triggerSwitchPlayer()}
              >
                SWITCH PLAYER
              </button>
            )}
          </div>
        </div>
      )}

      {/* Desktop Keyboard Hints */}
      {!showTouch && (
        <div className="key-hints">
          <span><b>WASD/Arrows</b> {isPenalty ? 'Sasar' : 'Gerak'}</span>
          <span><b>Space/F</b> Tahan Shoot</span>
          {!isPenalty && <span><b>E/G</b> Pass</span>}
          {!isPenalty && <span><b>Shift</b> Sprint</span>}
          {!isPenalty && <span><b>V</b> Tackle</span>}
          {!isPenalty && <span><b>Q</b> Switch</span>}
          {config.p2Human && <span><b>P2:</b> Arrows + K Shoot / L Pass</span>}
        </div>
      )}

      {/* Pause Modal */}
      {hud.phase === 'paused' && (
        <div className="modal-backdrop">
          <div className="modal-box" style={{ textAlign: 'center', maxWidth: 360 }}>
            <h2 className="display-title" style={{ fontSize: '2.2rem', marginBottom: 14 }}>
              PERLAWANAN DIJEDA
            </h2>
            <p style={{ color: '#9eb5aa', margin: '0 0 18px', fontSize: '0.88rem' }}>
              {homeTeam.name} <b>{hud.homeGoals} - {hud.awayGoals}</b> {awayTeam.name}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button className="btn-primary" onClick={() => engineRef.current?.togglePause()} type="button">
                <Play size={16} fill="currentColor" /> SAMBUNG MAIN
              </button>
              <button className="btn-secondary" onClick={onExit} type="button">
                <ArrowLeft size={16} /> KELUAR KE MENU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
