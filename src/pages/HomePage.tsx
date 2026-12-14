import { useMemo, useState } from 'react';
import { today } from '../bazi/chart';
import { ClientList, GROUPS, type GroupBy } from '../components/ClientList';
import type { Client } from '../domain/types';
import { usePersist } from '../lib/usePersist';

export function Today({ onClick }: { onClick: () => void }) {
  const day = useMemo(() => today(), []);
  return (
    <button type="button" className="today" aria-label="打开万年历" onClick={onClick}>
      <span className="today-lunar">今天{' '}<br />{day.lunar}</span>
      <div className="today-gz">
        {day.ganZhi.map((g, i) => (
          <span key={i}>
            {g}
            <small>{'年月日'[i]}</small>
          </span>
        ))}
      </div>
    </button>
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
  onToday: () => void;
}) {
  const { clients } = props;
  const [query, setQuery] = useState('');
  const [group, setGroup] = usePersist<GroupBy>('guan-group', GROUPS);
  // 人少时名单一眼看完，不用再列最近看过的。
  const recent = clients.length > 8 && !query.trim() ? props.recent.map((id) => clients.find((c) => c.id === id)).filter((c): c is Client => Boolean(c)).slice(0, 6) : [];

  return (
    <div className={props.pane ? 'client-pane' : 'page home'}>
      <Today onClick={props.onToday} />
      <div className="home-tools">
        <input type="search" aria-label="搜命主" placeholder="搜称呼、干支、属相" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" className="btn" onClick={props.onNewClient}>添加</button>
      </div>
      {recent.length > 0 && (
        <div className="recent">
          <small>最近看过</small>
          {recent.map((c) => <button type="button" key={c.id} className="kai" onClick={() => props.onOpenClient(c.id)}>{c.name || '未填称呼'}</button>)}
        </div>
      )}
      {clients.length > 1 && (
        <div className="group-by" role="group" aria-label="名单怎么分组">
          {GROUPS.map((g) => <button type="button" key={g} className={g === group ? 'on' : ''} aria-pressed={g === group} onClick={() => setGroup(g)}>{g}</button>)}
        </div>
      )}
      <ClientList clients={clients} query={query} group={group} current={props.current} onOpen={props.onOpenClient} />
    </div>
  );
}
