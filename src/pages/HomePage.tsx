import { useMemo, useState } from 'react';
import { today } from '../bazi/chart';
import { ClientList } from '../components/ClientList';
import { Gz } from '../components/Gz';
import type { Client } from '../domain/types';

export function Today() {
  const day = useMemo(() => today(), []);
  return (
    <header className="today">
      <span className="today-lunar">今天{' '}<br />{day.lunar}</span>
      <div className="today-gz">
        {day.ganZhi.map((g, i) => (
          <span key={i}>
            <Gz text={g} />
            <small>{'年月日'[i]}</small>
          </span>
        ))}
      </div>
    </header>
  );
}

// 命主名单页。宽屏时整块放在左栏常驻（pane），current 是右边正开着的那位。
export function HomePage(props: {
  clients: Client[];
  recent: string[];
  current?: string;
  pane?: boolean;
  onOpenClient: (id: string) => void;
  onNewClient: () => void;
}) {
  const { clients } = props;
  const [query, setQuery] = useState('');
  // 人少时名单一眼看完，不用再列最近看过的。
  const recent = clients.length > 8 && !query.trim() ? props.recent.map((id) => clients.find((c) => c.id === id)).filter((c): c is Client => Boolean(c)).slice(0, 6) : [];

  return (
    <div className={props.pane ? 'client-pane' : 'page home'}>
      <Today />
      <div className="home-tools">
        <input type="search" aria-label="搜命主" placeholder={`搜称呼、备注、干支${clients.length ? `（${clients.length} 位）` : ''}`} value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" className="btn go" onClick={props.onNewClient}>添加</button>
      </div>
      {recent.length > 0 && (
        <div className="recent">
          <small>最近看过</small>
          {recent.map((c) => <button type="button" key={c.id} className="kai" onClick={() => props.onOpenClient(c.id)}>{c.name || '未填称呼'}</button>)}
        </div>
      )}
      <ClientList clients={clients} query={query} current={props.current} onOpen={props.onOpenClient} />
    </div>
  );
}
