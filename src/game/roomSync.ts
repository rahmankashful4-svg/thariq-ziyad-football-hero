// Lightweight real-time room lobby sync across browser tabs using BroadcastChannel + localStorage.
// Enables genuine 1–4 player room creation, code joining, and live lobby updates without requiring external API keys.

export interface RoomMember {
  id: string;
  name: string;
  club: string;
  isHost: boolean;
  isAI?: boolean;
  teamSlot: 'A' | 'B';
  ready: boolean;
}

export interface RoomState {
  code: string;
  hostId: string;
  playerCount: 1 | 2 | 3 | 4;
  mode: '1v1' | '2v2';
  members: RoomMember[];
  started: boolean;
  updatedAt: number;
}

const CHANNEL_PREFIX = 'tz_hero_room_';

export class RoomSyncClient {
  private channel: BroadcastChannel | null = null;
  private roomCode = '';
  private onUpdate: (state: RoomState) => void;

  constructor(onUpdate: (state: RoomState) => void) {
    this.onUpdate = onUpdate;
  }

  public joinChannel(code: string) {
    this.close();
    this.roomCode = code.toUpperCase();
    if (typeof BroadcastChannel !== 'undefined') {
      this.channel = new BroadcastChannel(CHANNEL_PREFIX + this.roomCode);
      this.channel.onmessage = (ev) => {
        if (ev.data?.type === 'ROOM_STATE') {
          this.onUpdate(ev.data.payload as RoomState);
        }
      };
    }
    const existing = this.readSnapshot();
    if (existing) this.onUpdate(existing);
  }

  public publish(state: RoomState) {
    try {
      localStorage.setItem(CHANNEL_PREFIX + state.code, JSON.stringify(state));
    } catch {
      // ignore
    }
    this.channel?.postMessage({ type: 'ROOM_STATE', payload: state });
    this.onUpdate(state);
  }

  public readSnapshot(): RoomState | null {
    if (!this.roomCode) return null;
    try {
      const raw = localStorage.getItem(CHANNEL_PREFIX + this.roomCode);
      return raw ? (JSON.parse(raw) as RoomState) : null;
    } catch {
      return null;
    }
  }

  public close() {
    if (this.channel) {
      this.channel.close();
      this.channel = null;
    }
  }
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'TZ';
  for (let i = 0; i < 4; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}
