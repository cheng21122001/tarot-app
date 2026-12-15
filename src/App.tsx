import type { Session } from '@supabase/supabase-js';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { supabase } from './data/supabase';
import { LOCAL_USER, useDocs } from './data/useDocs';
import { newClient, type BirthInfo, type Client } from './domain/types';
import { useHashRoute } from './lib/useHashRoute';
import { useWide } from './lib/useMedia';
import { readPref, writePref } from './lib/usePersist';
import { useSwipeBack } from './lib/useSwipeBack';
import { ClientPage } from './pages/ClientPage';
import { HomePage } from './pages/HomePage';
import { Login } from './pages/Login';
import { SettingsPage } from './pages/SettingsPage';
import { TarotPage } from './pages/TarotPage';

const QimenPage = lazy(() => import('./pages/QimenPage'));
const ToolsPage = lazy(() => import('./pages/ToolsPage'));
const CompatPage = lazy(() => import('./pages/CompatPage'));
import './pages/pages.css';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // 仅开发环境：?local 跳过登录，用来在本机预览界面（不会进生产包）。
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('local')) return <Shell userId={LOCAL_USER} />;
  if (session === undefined) return null;
  if (!session) return <Login />;
  return <Shell userId={session.user.id} email={session.user.email} />;
}

type Tab = 'clients' | 'tarot' | 'qimen' | 'tools' | 'settings';
const TABS: { id: Tab; label: string; hash: string }[] = [
  { id: 'clients', label: '命主', hash: '#/' },
  { id: 'tarot', label: '塔罗', hash: '#/tarot' },
  { id: 'qimen', label: '奇门', hash: '#/qimen' },
  { id: 'tools', label: '工具', hash: '#/tools' },
  { id: 'settings', label: '设置', hash: '#/settings' },
];

function Shell({ userId, email }: { userId: string; email?: string }) {
  const { clients, readings, loaded, synced, saveDoc, deleteDocs } = useDocs(userId);
  const [hash, go] = useHashRoute();
  const drafts = useRef(new Map<string, Client>());
  const route = hash.match(/^#\/c\/([0-9a-f-]+)$/);
  const heRoute = hash.match(/^#\/he\/([0-9a-f-]+)\/([0-9a-f-]+)$/);
  const tab: Tab = TABS.find((t) => t.hash === hash && t.id !== 'clients')?.id ?? 'clients';
  // 塔罗、奇门打开过就一直挂着（切走时隐藏），切回来抽的牌、选的时间都还在。
  const [visited, setVisited] = useState<Set<Tab>>(() => new Set([tab]));
  useEffect(() => setVisited((v) => (v.has(tab) ? v : new Set([...v, tab]))), [tab]);

  const wide = useWide();
  // 最近看过的命主，只记在本机。
  const [recent, setRecent] = useState<string[]>(() => readPref<string[]>('guan-recent', []));
  const openId = route?.[1];
  useEffect(() => {
    if (openId) setRecent((r) => [openId, ...r.filter((x) => x !== openId)].slice(0, 12));
  }, [openId]);
  useEffect(() => writePref('guan-recent', recent), [recent]);
  const openClient = useCallback((id: string) => go(`#/c/${id}`), [go]);

  // 命主页可以右滑或点左上角返回列表；直接打开深层链接没有上一页时回列表。
  const back = useCallback(() => {
    if (window.history.length > 1) window.history.back();
    else go('#/');
  }, [go]);
  useSwipeBack(Boolean(route || heRoute), back);

  // 换页时：命主列表回到离开时的位置，其他页从顶部开始。
  const scrollMemory = useRef(new Map<string, number>());
  const lastHash = useRef(hash);
  useLayoutEffect(() => {
    if (lastHash.current === hash) return;
    scrollMemory.current.set(lastHash.current, window.scrollY);
    lastHash.current = hash;
    window.scrollTo(0, scrollMemory.current.get(hash) ?? 0);
  }, [hash]);

  const createClient = (birth?: BirthInfo) => {
    const c = { ...newClient(), ...(birth ? { birth } : {}) };
    drafts.current.set(c.id, c);
    go(`#/c/${c.id}`);
  };

  let clientsPage = null;
  if (heRoute) {
    const [a, b] = [clients.find((x) => x.id === heRoute[1]), clients.find((x) => x.id === heRoute[2])];
    clientsPage = a && b ? (
      <Suspense fallback={<p className="empty">载入合盘…</p>}>
        <CompatPage a={a} b={b} onBack={back} />
      </Suspense>
    ) : loaded ? (
      <div className="page">
        <p className="empty">找不到这两位命主</p>
        <button type="button" className="link" onClick={() => go('#/')}>返回命主列表</button>
      </div>
    ) : null;
  } else if (route) {
    const c = clients.find((x) => x.id === route[1]) ?? drafts.current.get(route[1]);
    if (c) {
      clientsPage = (
        <ClientPage
          key={c.id}
          initial={c}
          onSave={saveDoc}
          onDelete={() => {
            drafts.current.delete(c.id);
            // 测算功能已从界面拿掉，但删命主时顺带清掉 TA 名下的旧测算数据。
            deleteDocs([c.id, ...readings.filter((r) => r.clientId === c.id).map((r) => r.id)]);
            go('#/');
          }}
          onHome={() => go('#/')}
          others={clients.filter((x) => x.id !== c.id)}
          onOpen={openClient}
          onCompat={(otherId) => go(`#/he/${c.id}/${otherId}`)}
        />
      );
    } else if (loaded) {
      clientsPage = (
        <div className="page">
          <p className="empty">找不到这位命主</p>
          <button type="button" className="link" onClick={() => go('#/')}>返回命主列表</button>
        </div>
      );
    }
  } else {
    clientsPage = wide ? <p className="pick-one">从左边选一位命主</p> : <HomePage clients={clients} recent={recent} onOpenClient={openClient} onNewClient={() => createClient()} onToday={() => go('#/tools')} />;
  }

  return (
    <>
      {tab === 'clients' && wide && <HomePage pane clients={clients} recent={recent} current={openId ?? heRoute?.[1]} onOpenClient={openClient} onNewClient={() => createClient()} onToday={() => go('#/tools')} />}
      {tab === 'clients' && <div className={wide ? 'beside-pane' : undefined}>{clientsPage}</div>}
      {visited.has('tarot') && (
        <div hidden={tab !== 'tarot'}>
          <TarotPage />
        </div>
      )}
      {visited.has('qimen') && (
        <div hidden={tab !== 'qimen'}>
          <Suspense fallback={<p className="empty">载入奇门…</p>}>
            <QimenPage />
          </Suspense>
        </div>
      )}
      {visited.has('tools') && (
        <div hidden={tab !== 'tools'}>
          <Suspense fallback={<p className="empty">载入…</p>}>
            <ToolsPage clients={clients} onOpen={openClient} onCreate={createClient} />
          </Suspense>
        </div>
      )}
      {tab === 'settings' && <SettingsPage email={email} synced={synced} onSignOut={() => void supabase.auth.signOut()} />}

      <nav className="tab-bar" aria-label="主导航">
        {TABS.map((t) => (
          <button type="button" key={t.id} className={tab === t.id ? 'on' : ''} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.hash)}>
            <TabIcon id={t.id} />
            {t.id === 'settings' && !synced && <i className="unsynced-dot" aria-label="有改动未同步" />}
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}

// 底部导航的小图标：线条画，和字一起用 currentColor。
function TabIcon({ id }: { id: Tab }) {
  const common = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };
  if (id === 'clients') return <svg {...common}><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" /></svg>;
  if (id === 'tarot') return <svg {...common}><rect x="6" y="3.5" width="12" height="17" rx="1.8" /><path d="M12 8.5l1.2 2.4 2.6.4-1.9 1.8.5 2.6-2.4-1.3-2.4 1.3.5-2.6-1.9-1.8 2.6-.4z" /></svg>;
  if (id === 'qimen') return <svg {...common}><rect x="4" y="4" width="16" height="16" rx="1.5" /><path d="M9.3 4v16M14.7 4v16M4 9.3h16M4 14.7h16" /></svg>;
  if (id === 'tools') return <svg {...common}><rect x="4" y="5.5" width="16" height="14.5" rx="1.8" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 13.5h2M14 13.5h2M8 16.8h2" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="3" /><path d="M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4L18 18M6 18l1.6-1.6M16.4 7.6L18 6" /></svg>;
}
