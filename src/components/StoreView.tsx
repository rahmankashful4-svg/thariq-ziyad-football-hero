import { useState } from 'react';
import { Package, ShoppingBag, Shirt, Footprints, Coins, Check } from 'lucide-react';
import type { GearItem, PackItem, PlayerCardData, UserProfile } from '../types/game';
import { PACKS } from '../data/catalog';
import { PlayerCard } from './PlayerCard';

interface StoreViewProps {
  profile: UserProfile;
  players: PlayerCardData[];
  marketListings: PlayerCardData[];
  gear: GearItem[];
  onBuyPack: (pack: PackItem) => void;
  onBuyPlayer: (player: PlayerCardData, isMarket?: boolean) => void;
  onBuyOrEquipGear: (gearId: string) => void;
}

export function StoreView({
  profile,
  players,
  marketListings,
  gear,
  onBuyPack,
  onBuyPlayer,
  onBuyOrEquipGear,
}: StoreViewProps) {
  const [subTab, setSubTab] = useState<'packs' | 'players' | 'gear' | 'market'>('packs');
  const shopPlayers = players.filter((p) => !p.owned);
  const jerseys = gear.filter((g) => g.type === 'jersey');
  const boots = gear.filter((g) => g.type === 'boots');

  return (
    <div>
      <div className="section-head">
        <h2>Kedai Coin &amp; Pasaran Pemain</h2>
        <div className="coin-chip">
          <Coins size={16} /> {profile.coins.toLocaleString()}
        </div>
      </div>

      <div className="pill-tabs">
        <button id="tab-store-packs" className={`pill-tab ${subTab === 'packs' ? 'active' : ''}`} onClick={() => setSubTab('packs')} type="button">
          <Package size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Player Packs
        </button>
        <button id="tab-store-players" className={`pill-tab ${subTab === 'players' ? 'active' : ''}`} onClick={() => setSubTab('players')} type="button">
          <ShoppingBag size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Beli Pemain
        </button>
        <button id="tab-store-gear" className={`pill-tab ${subTab === 'gear' ? 'active' : ''}`} onClick={() => setSubTab('gear')} type="button">
          <Shirt size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} /> Jersi &amp; Kasut
        </button>
        <button id="tab-store-market" className={`pill-tab ${subTab === 'market' ? 'active' : ''}`} onClick={() => setSubTab('market')} type="button">
          Pasaran Lelong ({marketListings.length})
        </button>
      </div>

      {subTab === 'packs' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 14 }}>
          {PACKS.map((pack) => (
            <div
              key={pack.id}
              className="panel"
              style={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                borderColor: `${pack.accent}66`,
                background: `linear-gradient(155deg, rgba(17,36,28,0.96), rgba(9,19,15,0.98))`,
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.1em', color: pack.accent }}>
                  {pack.tierLabel}
                </div>
                <h3 className="display-title" style={{ fontSize: '1.75rem', margin: '4px 0 8px' }}>
                  {pack.name}
                </h3>
                <div
                  style={{
                    height: 92,
                    borderRadius: 14,
                    background: `radial-gradient(circle at 50% 35%, ${pack.accent}44, rgba(0,0,0,0.4))`,
                    border: `1px solid ${pack.accent}55`,
                    display: 'grid',
                    placeItems: 'center',
                    marginBottom: 12,
                  }}
                >
                  <Package size={42} color={pack.accent} />
                </div>
                <p style={{ fontSize: '0.8rem', color: '#9eb5aa', margin: '0 0 14px', lineHeight: 1.4 }}>
                  {pack.description}
                </p>
              </div>
              <button
                id={`btn-buy-${pack.id}`}
                className="btn-primary"
                style={{ width: '100%' }}
                disabled={profile.coins < pack.price}
                onClick={() => onBuyPack(pack)}
                type="button"
              >
                <Coins size={16} /> BUKA ({pack.price.toLocaleString()})
              </button>
            </div>
          ))}
        </div>
      )}

      {subTab === 'players' && (
        <div>
          {shopPlayers.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 30 }}>
              Semua pemain kedai telah anda miliki! Buka Player Packs untuk bintang baharu.
            </div>
          ) : (
            <div className="card-grid">
              {shopPlayers.map((p) => (
                <PlayerCard
                  key={p.id}
                  player={p}
                  footer={
                    <button
                      className="btn-primary"
                      style={{ width: '100%', padding: '7px 10px', fontSize: '0.95rem' }}
                      disabled={profile.coins < p.price}
                      onClick={() => onBuyPlayer(p, false)}
                      type="button"
                    >
                      🪙 {p.price.toLocaleString()}
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'gear' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <h3 className="display-title" style={{ fontSize: '1.45rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Shirt size={18} color="#f5b82e" /> Jersi Pasukan 3D
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
              {jerseys.map((g) => {
                const equipped = profile.equippedJerseyId === g.id;
                return (
                  <div key={g.id} className="panel">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: `linear-gradient(135deg, ${g.color} 55%, ${g.secondaryColor || '#111'} 55%)`,
                          border: '2px solid rgba(255,255,255,0.25)',
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{g.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#9eb5aa' }}>{g.description}</div>
                      </div>
                    </div>
                    <button
                      className={equipped ? 'btn-secondary' : g.owned ? 'btn-emerald' : 'btn-primary'}
                      style={{ width: '100%', padding: '8px 12px', fontSize: '0.92rem' }}
                      disabled={equipped || (!g.owned && profile.coins < g.price)}
                      onClick={() => onBuyOrEquipGear(g.id)}
                      type="button"
                    >
                      {equipped ? (
                        <>
                          <Check size={14} /> DIPAKAI
                        </>
                      ) : g.owned ? (
                        'PAKAI SEKARANG'
                      ) : (
                        `BELI 🪙 ${g.price.toLocaleString()}`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="display-title" style={{ fontSize: '1.45rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Footprints size={18} color="#22c55e" /> Kasut Bola 3D
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 12 }}>
              {boots.map((g) => {
                const equipped = profile.equippedBootsId === g.id;
                return (
                  <div key={g.id} className="panel">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                      <div
                        style={{
                          width: 44,
                          height: 44,
                          borderRadius: 12,
                          background: g.color,
                          border: `3px solid ${g.accentColor || '#fff'}`,
                        }}
                      />
                      <div>
                        <div style={{ fontWeight: 800, fontSize: '0.9rem' }}>{g.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#9eb5aa' }}>{g.description}</div>
                      </div>
                    </div>
                    <button
                      className={equipped ? 'btn-secondary' : g.owned ? 'btn-emerald' : 'btn-primary'}
                      style={{ width: '100%', padding: '8px 12px', fontSize: '0.92rem' }}
                      disabled={equipped || (!g.owned && profile.coins < g.price)}
                      onClick={() => onBuyOrEquipGear(g.id)}
                      type="button"
                    >
                      {equipped ? (
                        <>
                          <Check size={14} /> DIPAKAI
                        </>
                      ) : g.owned ? (
                        'PAKAI SEKARANG'
                      ) : (
                        `BELI 🪙 ${g.price.toLocaleString()}`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'market' && (
        <div>
          <p style={{ fontSize: '0.82rem', color: '#9eb5aa', marginTop: 0 }}>
            Pasaran jual-beli menggunakan coin maya sahaja — tiada wang sebenar digunakan.
          </p>
          {marketListings.length === 0 ? (
            <div className="panel" style={{ textAlign: 'center', padding: 26 }}>
              Semua bidaan semasa sudah dibeli!
            </div>
          ) : (
            <div className="card-grid">
              {marketListings.map((p) => (
                <PlayerCard
                  key={p.id}
                  player={p}
                  footer={
                    <button
                      className="btn-emerald"
                      style={{ width: '100%', padding: '7px 10px', fontSize: '0.92rem' }}
                      disabled={profile.coins < (p.listingPrice || p.price)}
                      onClick={() => onBuyPlayer(p, true)}
                      type="button"
                    >
                      BELI 🪙 {(p.listingPrice || p.price).toLocaleString()}
                    </button>
                  }
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
