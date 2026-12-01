import { useMemo, useState } from 'react';
import { buildChart, today } from '../bazi/chart';
import { Gz } from '../components/Gz';
import type { Client } from '../domain/types';
import { groupByInitial } from '../lib/initial';

export function HomePage(props: {
  clients: Client[];
  onOpenClient: (id: string) => void;
  onNewClient: () => void;
  onOpenTool: (t: 'tarot' | 'qimen') => void;
  onSignOut: () => void;
}) {
  const { clients } = props;
  const [query, setQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const day = useMemo(() => today(), []);
  const q = query.trim().toLowerCase();
  const shown = q ? clients.filter((c) => c.name.toLowerCase().includes(q) || c.note.toLowerCase().includes(q)) : clients;
  const groups = groupByInitial(shown, (c) => c.name);

  return (
    <div className="page">
      <header className="today">
        <div className="today-top">
          <span>今天 {day.lunar}</span>
          <button type="button" className="link" onClick={() => setSettingsOpen(true)}>设置</button>
        </div>
        <div className="today-gz">
          {day.ganZhi.map((g, i) => (
            <span key={i}>
              <Gz text={g} />
              <small>{'年月日'[i]}</small>
            </span>
          ))}
        </div>
      </header>

      <nav className="home-entries" aria-label="工具">
        <button type="button" className="entry" onClick={() => props.onOpenTool('tarot')}>
          <strong>塔罗</strong>
          <span>选牌阵，录入抽到的牌</span>
        </button>
        <button type="button" className="entry" onClick={() => props.onOpenTool('qimen')}>
          <strong>奇门</strong>
          <span>按时间起局，选问事看用神</span>
        </button>
      </nav>

      <div className="home-tools">
        <input type="search" placeholder={`搜称呼或备注${clients.length ? `（共 ${clients.length} 位）` : ''}`} value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>

      {shown.length === 0 && <p className="empty">{clients.length ? '没有匹配的命主。' : '还没有命主。点下面的按钮添加第一位，录入出生信息就能排盘。'}</p>}
      {groups.map((g) => (
        <section key={g.letter} className="letter-group">
          <h2 className="letter">{g.letter}</h2>
          <ul className="rows">
            {g.items.map((c) => (
              <ClientRow key={c.id} client={c} onOpen={() => props.onOpenClient(c.id)} />
            ))}
          </ul>
        </section>
      ))}

      <button type="button" className="fab" onClick={props.onNewClient}>添加命主</button>
      {settingsOpen && <SettingsSheet onSignOut={props.onSignOut} onClose={() => setSettingsOpen(false)} />}
    </div>
  );
}

function ClientRow({ client: c, onOpen }: { client: Client; onOpen: () => void }) {
  const chart = buildChart(c.birth, new Date().getFullYear());
  return (
    <li>
      <button type="button" className="row" onClick={onOpen}>
        <span className="row-main">
          <span className="row-title kai">{c.name || '未填称呼'}</span>
          {chart ? (
            <span className="row-gz">
              {chart.pillars.map((p) => <Gz key={p.label} text={p.gan + p.zhi} />)}
            </span>
          ) : (
            <span className="row-sub">出生信息没填完</span>
          )}
        </span>
      </button>
    </li>
  );
}

function SettingsSheet({ onSignOut, onClose }: { onSignOut: () => void; onClose: () => void }) {
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal sheet" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <strong>设置</strong>
          <button type="button" className="link" onClick={onClose}>完成</button>
        </div>
        <div className="sheet-body">
          <button type="button" className="btn" onClick={onSignOut}>退出登录</button>
        </div>
      </div>
    </div>
  );
}
