import { useEffect, useState } from 'react';
import type { BirthPlace } from '../domain/types';
import { COMMON_TIMEZONES, searchCities, searchOnline, type PlaceHit } from '../vedic/cities';

const coordText = (p: BirthPlace) =>
  `${p.lat >= 0 ? '北纬' : '南纬'}${Math.abs(p.lat).toFixed(3)}° ${p.lon >= 0 ? '东经' : '西经'}${Math.abs(p.lon).toFixed(3)}°`;

// 出生地：联网搜到区县乡镇；没网时退回内置的大城市；都不行可以手填经纬度。
export function PlaceEditor({ place, onChange }: { place: BirthPlace | null | undefined; onChange: (p: BirthPlace | null) => void }) {
  const [editing, setEditing] = useState(!place);
  const [q, setQ] = useState('');
  const [online, setOnline] = useState<{ q: string; list: PlaceHit[] | null; error: boolean }>({ q: '', list: null, error: false });
  const [manual, setManual] = useState(false);
  const [m, setM] = useState({ name: '', lat: '', lon: '', tz: 'Asia/Shanghai' });

  const local = searchCities(q);
  const query = q.trim();

  useEffect(() => {
    if (query.length < 2 && !/[一-鿿]/.test(query)) return;
    const ctl = new AbortController();
    const timer = window.setTimeout(() => {
      searchOnline(query, ctl.signal)
        .then((list) => setOnline({ q: query, list, error: false }))
        .catch((e) => {
          if ((e as Error).name !== 'AbortError') setOnline({ q: query, list: null, error: true });
        });
    }, 700); // Nominatim 要求每秒不超过一次请求
    return () => {
      ctl.abort();
      window.clearTimeout(timer);
    };
  }, [query]);

  const pick = (p: BirthPlace) => {
    onChange(p);
    setEditing(false);
    setQ('');
    setManual(false);
  };

  if (!editing && place) {
    return (
      <div className="field">
        <span>出生地</span>
        <div className="place-show">
          <strong>{place.name || '手填坐标'}</strong>
          <small>{coordText(place)} · {place.tz}</small>
          <button type="button" className="link" onClick={() => setEditing(true)}>更改</button>
        </div>
      </div>
    );
  }

  const shownOnline = online.q === query ? online : null;
  const lat = Number(m.lat);
  const lon = Number(m.lon);
  const manualOk = m.lat.trim() !== '' && m.lon.trim() !== '' && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

  return (
    <div className="field place-edit">
      <span>出生地（吠陀占星排上升要用，八字用不到）</span>
      {!manual ? (
        <>
          <input type="search" placeholder="搜到区县乡镇，如 屯溪区、汉旺镇、Singapore" value={q} onChange={(e) => setQ(e.target.value)} />
          {query && (
            <ul className="place-results">
              {shownOnline?.list?.map((p) => (
                <li key={`o-${p.name}-${p.lat}-${p.lon}`}>
                  <button type="button" onClick={() => pick({ name: p.path ? `${p.name}（${p.path}）` : p.name, lat: p.lat, lon: p.lon, tz: p.tz })}>
                    <span className="place-main">
                      <span className="place-title">
                        <strong>{p.name}</strong>
                        {p.kind && <em className="place-kind">{p.kind}</em>}
                      </span>
                      {p.path && <span className="place-path">{p.path}</span>}
                    </span>
                    <small>{coordText(p)}</small>
                  </button>
                </li>
              ))}
              {(!shownOnline?.list || shownOnline.list.length === 0) &&
                local.map((p) => (
                  <li key={`l-${p.name}`}>
                    <button type="button" onClick={() => pick(p)}>
                      <span className="place-main"><strong>{p.name}</strong><span className="place-path">内置城市（市中心）</span></span>
                      <small>{coordText(p)}</small>
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {query && !shownOnline && <p className="hint">正在搜索…可以直接搜到区、县、镇，如 屯溪、汉旺镇。</p>}
          {query && shownOnline?.error && <p className="hint">联网搜索没连上，{local.length ? '先列出内置的大城市，' : ''}也可以手填经纬度。</p>}
          {query && shownOnline?.list?.length === 0 && <p className="hint">没找到这个地方，换个写法（如加上「镇」「县」）试试，或手填经纬度。</p>}
          <div className="place-actions">
            <button type="button" className="link" onClick={() => setManual(true)}>手填经纬度</button>
            {place && <button type="button" className="link" onClick={() => setEditing(false)}>取消</button>}
          </div>
        </>
      ) : (
        <>
          <div className="place-manual">
            <input placeholder="地名（可不填）" value={m.name} onChange={(e) => setM({ ...m, name: e.target.value })} />
            <input inputMode="decimal" placeholder="纬度，如 30.57（南纬为负）" value={m.lat} onChange={(e) => setM({ ...m, lat: e.target.value })} />
            <input inputMode="decimal" placeholder="经度，如 104.07（西经为负）" value={m.lon} onChange={(e) => setM({ ...m, lon: e.target.value })} />
            <select value={m.tz} onChange={(e) => setM({ ...m, tz: e.target.value })} aria-label="时区">
              {COMMON_TIMEZONES.map(([tz, label]) => <option key={tz} value={tz}>{label}</option>)}
            </select>
          </div>
          <div className="place-actions">
            <button type="button" className="btn" disabled={!manualOk} onClick={() => pick({ name: m.name.trim(), lat, lon, tz: m.tz })}>用这个坐标</button>
            <button type="button" className="link" onClick={() => setManual(false)}>返回搜索</button>
          </div>
        </>
      )}
    </div>
  );
}
