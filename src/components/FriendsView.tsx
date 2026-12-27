import { useEffect, useRef, useState } from 'react';
import { Users, UserPlus, Check, Copy, Play, MessageCircle, Swords } from 'lucide-react';
import type { ChatMessage, FriendItem, MatchLaunchConfig, UserProfile } from '../types/game';
import { SAFE_QUICK_CHAT_MESSAGES } from '../data/safety';
import { generateRoomCode, type RoomState, RoomSyncClient } from '../game/roomSync';

interface FriendsViewProps {
  profile: UserProfile;
  friends: FriendItem[];
  messages: ChatMessage[];
  onAddFriend: (code: string) => void;
  onAcceptFriend: (friendId: string) => void;
  onSendQuickChat: (friendId: string, text: string) => void;
  onLaunchMatch: (config: MatchLaunchConfig) => void;
  onToast: (msg: string) => void;
}

export function FriendsView({
  profile,
  friends,
  messages,
  onAddFriend,
  onAcceptFriend,
  onSendQuickChat,
  onLaunchMatch,
  onToast,
}: FriendsViewProps) {
  const [friendCodeInput, setFriendCodeInput] = useState('');
  const [activeChatId, setActiveChatId] = useState<string>('fr-hiraki');
  const [playerCount, setPlayerCount] = useState<1 | 2 | 3 | 4>(2);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [room, setRoom] = useState<RoomState | null>(null);
  const syncRef = useRef<RoomSyncClient | null>(null);

  useEffect(() => {
    syncRef.current = new RoomSyncClient((nextRoom) => {
      setRoom(nextRoom);
    });
    return () => {
      syncRef.current?.close();
    };
  }, []);

  const createRoom = () => {
    const code = generateRoomCode();
    const initial: RoomState = {
      code,
      hostId: profile.playerCode,
      playerCount,
      mode: playerCount >= 3 ? '2v2' : '1v1',
      members: [
        { id: profile.playerCode, name: profile.displayName, club: profile.clubName, isHost: true, teamSlot: 'A', ready: true },
        ...(playerCount >= 2
          ? [{ id: 'ai-hiraki', name: 'Hiraki (Rakan)', club: 'Kiki Strikers', isHost: false, isAI: true, teamSlot: (playerCount >= 3 ? 'A' : 'B') as 'A' | 'B', ready: true }]
          : []),
        ...(playerCount >= 3
          ? [{ id: 'ai-anas', name: 'Anas (Rakan)', club: 'Anas Vision XI', isHost: false, isAI: true, teamSlot: 'B' as const, ready: true }]
          : []),
        ...(playerCount >= 4
          ? [{ id: 'ai-danial', name: 'Danial', club: 'Harimau Muda', isHost: false, isAI: true, teamSlot: 'B' as const, ready: true }]
          : []),
      ],
      started: false,
      updatedAt: Date.now(),
    };
    syncRef.current?.joinChannel(code);
    syncRef.current?.publish(initial);
    onToast(`Bilik ${code} berjaya dicipta!`);
  };

  const joinRoomByCode = () => {
    const code = joinCodeInput.trim().toUpperCase();
    if (code.length < 4) {
      onToast('Masukkan kod bilik yang sah.');
      return;
    }
    syncRef.current?.joinChannel(code);
    const snap = syncRef.current?.readSnapshot();
    if (snap) {
      const exists = snap.members.some((m) => m.id === profile.playerCode);
      const updated: RoomState = {
        ...snap,
        members: exists
          ? snap.members
          : [...snap.members, { id: profile.playerCode, name: profile.displayName, club: profile.clubName, isHost: false, teamSlot: 'B', ready: true }],
        updatedAt: Date.now(),
      };
      syncRef.current?.publish(updated);
      onToast(`Berjaya sertai bilik ${code}!`);
    } else {
      onToast(`Tiada bilik aktif ditemui dengan kod ${code} pada pelayar ini.`);
    }
  };

  const startRoomMatch = (p2Human: boolean, friendlyName?: string) => {
    onLaunchMatch({
      mode: 'multiplayer_local',
      homeTeamId: profile.selectedTeamId,
      awayTeamId: 'bra',
      stadiumId: profile.selectedStadiumId,
      durationSeconds: 90,
      difficulty: 0.62,
      playerCount,
      p2Human,
      roomCode: room?.code,
      friendlyFriendName: friendlyName,
    });
  };

  const acceptedFriends = friends.filter((f) => f.status === 'accepted');
  const pendingFriends = friends.filter((f) => f.status === 'pending_in');
  const chatMessages = messages.filter((m) => m.friendId === activeChatId);
  const activeFriend = acceptedFriends.find((f) => f.id === activeChatId) || acceptedFriends[0];

  return (
    <div>
      <div className="section-head">
        <h2>Kawan &amp; Multiplayer (1–4 Pemain)</h2>
        <span style={{ fontSize: '0.78rem', color: '#86efac', fontWeight: 700 }}>
          ID Anda: {profile.playerCode}
        </span>
      </div>

      {/* 1-4 Player Room Lobby */}
      <div className="panel" style={{ marginBottom: 16, borderColor: 'rgba(245,184,46,0.35)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 12 }}>
          <div>
            <h3 className="display-title" style={{ fontSize: '1.55rem' }}>
              <Users size={18} style={{ verticalAlign: 'middle', marginRight: 6, color: '#f5b82e' }} />
              Bilik Permainan 1–4 Pemain
            </h3>
            <p style={{ margin: '2px 0 0', fontSize: '0.78rem', color: '#9eb5aa' }}>
              Cipta kod bilik untuk segerak tab pelayar secara langsung atau main 2P satu papan kekunci (P1: WASD • P2: Arrows).
            </p>
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            {([1, 2, 3, 4] as const).map((n) => (
              <button
                key={n}
                className={`pill-tab ${playerCount === n ? 'active' : ''}`}
                onClick={() => setPlayerCount(n)}
                type="button"
              >
                {n}P
              </button>
            ))}
          </div>
        </div>

        {!room ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
            <button id="btn-create-room" className="btn-primary" onClick={createRoom} type="button">
              CIPTA BILIK ({playerCount} PEMAIN)
            </button>

            <button
              id="btn-local-2p"
              className="btn-emerald"
              onClick={() => startRoomMatch(true)}
              type="button"
            >
              <Swords size={16} /> MAIN 2P TEMPATAN (1 SKRIN)
            </button>

            <div style={{ display: 'flex', gap: 6 }}>
              <input
                className="field-input"
                placeholder="Kod Bilik (cth: TZ4821)"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                maxLength={8}
              />
              <button className="btn-secondary" onClick={joinRoomByCode} type="button">
                SERTAI
              </button>
            </div>
          </div>
        ) : (
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: 12, borderRadius: 12, background: 'rgba(245,184,46,0.1)', marginBottom: 10 }}>
              <div>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9eb5aa' }}>KOD BILIK AKTIF ({room.mode.toUpperCase()})</span>
                <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 800, color: '#fde047', letterSpacing: '0.08em' }}>
                  {room.code}
                </div>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  className="btn-secondary"
                  onClick={() => {
                    navigator.clipboard?.writeText(room.code).catch(() => {});
                    onToast(`Kod bilik ${room.code} disalin!`);
                  }}
                  type="button"
                >
                  <Copy size={14} /> Salin Kod
                </button>
                <button className="btn-primary" onClick={() => startRoomMatch(room.playerCount >= 2)} type="button">
                  <Play size={16} fill="currentColor" /> MULA PERLAWANAN
                </button>
                <button className="btn-ghost" onClick={() => setRoom(null)} type="button">
                  Tutup
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 8 }}>
              {room.members.map((m) => (
                <div key={m.id} style={{ padding: 10, borderRadius: 10, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}>
                  <div style={{ fontWeight: 800, fontSize: '0.86rem' }}>
                    {m.name} {m.isHost && '👑'}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: '#9eb5aa' }}>
                    {m.club} · Pasukan {m.teamSlot}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        <p style={{ fontSize: '0.7rem', color: '#6b8579', margin: '10px 0 0' }}>
          Tip: Untuk multiplayer rentas internet/telefon berbeza, struktur projek ini sedia disambungkan ke Supabase Realtime.
        </p>
      </div>

      {/* Add Friend + List + Filtered Quick Chat */}
      <div className="squad-layout">
        <div className="panel">
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            <input
              id="input-friend-code"
              className="field-input"
              placeholder="Tambah Friend ID (cth: ZYD-123)"
              value={friendCodeInput}
              onChange={(e) => setFriendCodeInput(e.target.value.toUpperCase())}
            />
            <button
              className="btn-emerald"
              onClick={() => {
                onAddFriend(friendCodeInput);
                setFriendCodeInput('');
              }}
              type="button"
            >
              <UserPlus size={16} />
            </button>
          </div>

          {pendingFriends.length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: '0.72rem', fontWeight: 800, color: '#fde047', marginBottom: 6 }}>
                PERMINTAAN KAWAN ({pendingFriends.length})
              </div>
              {pendingFriends.map((f) => (
                <div key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 8, borderRadius: 10, background: 'rgba(245,184,46,0.08)', marginBottom: 6 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.85rem' }}>{f.name}</div>
                    <div style={{ fontSize: '0.7rem', color: '#9eb5aa' }}>{f.friendCode} · {f.ovr} OVR</div>
                  </div>
                  <button className="btn-emerald" style={{ padding: '5px 10px', fontSize: '0.8rem' }} onClick={() => onAcceptFriend(f.id)} type="button">
                    <Check size={14} /> TERIMA
                  </button>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {acceptedFriends.map((f) => (
              <div
                key={f.id}
                onClick={() => setActiveChatId(f.id)}
                role="button"
                tabIndex={0}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: 9,
                  borderRadius: 12,
                  cursor: 'pointer',
                  background: activeChatId === f.id ? 'rgba(34,197,94,0.12)' : 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div style={{ position: 'relative', width: 42, height: 42, borderRadius: '50%', overflow: 'hidden', background: '#17382a', display: 'grid', placeItems: 'center', fontWeight: 800, flexShrink: 0 }}>
                  {f.avatar ? (
                    <img src={f.avatar} alt={f.name} style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }} />
                  ) : (
                    f.name.slice(0, 2).toUpperCase()
                  )}
                  <span style={{ position: 'absolute', bottom: 1, right: 1, width: 10, height: 10, borderRadius: '50%', background: f.online ? '#22c55e' : '#64748b', border: '2px solid #0d1d16' }} />
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{f.name}</div>
                  <div style={{ fontSize: '0.7rem', color: '#9eb5aa' }}>{f.clubName} · {f.lastSeen}</div>
                </div>
                <button
                  className="btn-primary"
                  style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                  onClick={(e) => {
                    e.stopPropagation();
                    startRoomMatch(false, f.name);
                  }}
                  type="button"
                >
                  LAGA
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Safe Filtered Quick Chat */}
        <div className="panel" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ fontWeight: 800, fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MessageCircle size={16} color="#22c55e" />
            Sembang Selamat — {activeFriend?.name || 'Rakan'}
          </div>
          <div style={{ flex: 1, minHeight: 160, maxHeight: 230, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, padding: 8, borderRadius: 10, background: 'rgba(0,0,0,0.25)' }}>
            {chatMessages.length === 0 ? (
              <span style={{ color: '#6b8579', fontSize: '0.78rem' }}>Mulakan perbualan pantas di bawah!</span>
            ) : (
              chatMessages.map((m) => (
                <div
                  key={m.id}
                  style={{
                    alignSelf: m.sender === 'me' ? 'flex-end' : 'flex-start',
                    background: m.sender === 'me' ? '#15803d' : '#1b3127',
                    padding: '6px 11px',
                    borderRadius: 12,
                    fontSize: '0.82rem',
                    maxWidth: '85%',
                  }}
                >
                  {m.text}
                </div>
              ))
            )}
          </div>
          <div style={{ fontSize: '0.68rem', color: '#9eb5aa' }}>Mesej ditapis khas untuk keselamatan pemain muda:</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {SAFE_QUICK_CHAT_MESSAGES.map((txt) => (
              <button
                key={txt}
                className="btn-ghost"
                style={{ fontSize: '0.72rem', padding: '5px 9px' }}
                onClick={() => activeFriend && onSendQuickChat(activeFriend.id, txt)}
                type="button"
              >
                {txt}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
