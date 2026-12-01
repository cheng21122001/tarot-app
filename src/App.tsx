import type { Session } from '@supabase/supabase-js';
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { supabase } from './data/supabase';
import { useDocs } from './data/useDocs';
import { newClient, type Client } from './domain/types';
import { useHashRoute } from './lib/useHashRoute';
import { useSwipeBack } from './lib/useSwipeBack';
import { ClientPage } from './pages/ClientPage';
import { HomePage } from './pages/HomePage';
import { Login } from './pages/Login';
import { TarotPage } from './pages/TarotPage';

const QimenPage = lazy(() => import('./pages/QimenPage'));
import './pages/pages.css';

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  // 仅开发环境：?local 跳过登录，用来在本机预览界面（不会进生产包）。
  if (import.meta.env.DEV && new URLSearchParams(window.location.search).has('local')) return <Shell userId="local-dev" />;
  if (session === undefined) return null;
  if (!session) return <Login />;
  return <Shell userId={session.user.id} />;
}

function Shell({ userId }: { userId: string }) {
  const { clients, readings, loaded, synced, saveDoc, deleteDocs } = useDocs(userId);
  const [hash, go] = useHashRoute();
  const drafts = useRef(new Map<string, Client>());
  const route = hash.match(/^#\/c\/([0-9a-f-]+)$/);
  // 返回上一页；直接打开深层链接没有上一页时回首页。
  const back = useCallback(() => {
    if (window.history.length > 1) window.history.back();
    else go('#/');
  }, [go]);
  const tool = hash === '#/tarot' ? 'tarot' : hash === '#/qimen' ? 'qimen' : null;
  useSwipeBack(Boolean(route) || Boolean(tool), back);

  // 换页时：首页回到离开时的位置，命主页从顶部开始。
  const scrollMemory = useRef(new Map<string, number>());
  const lastHash = useRef(hash);
  useLayoutEffect(() => {
    if (lastHash.current === hash) return;
    scrollMemory.current.set(lastHash.current, window.scrollY);
    lastHash.current = hash;
    window.scrollTo(0, route || tool ? 0 : (scrollMemory.current.get(hash) ?? 0));
  }, [hash, route, tool]);

  const createClient = () => {
    const c = newClient();
    drafts.current.set(c.id, c);
    go(`#/c/${c.id}`);
  };

  let page = null;
  if (tool === 'tarot') {
    page = <TarotPage onHome={() => go('#/')} />;
  } else if (tool === 'qimen') {
    page = (
      <Suspense fallback={<p className="empty">载入奇门…</p>}>
        <QimenPage onHome={() => go('#/')} />
      </Suspense>
    );
  } else if (route) {
    const c = clients.find((x) => x.id === route[1]) ?? drafts.current.get(route[1]);
    if (c) {
      page = (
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
        />
      );
    } else if (loaded) {
      page = (
        <div className="page">
          <p className="empty">找不到这位命主</p>
          <button type="button" className="link" onClick={() => go('#/')}>返回首页</button>
        </div>
      );
    }
  } else {
    page = <HomePage clients={clients} onOpenClient={(id) => go(`#/c/${id}`)} onNewClient={createClient} onOpenTool={(t) => go(`#/${t}`)} onSignOut={() => void supabase.auth.signOut()} />;
  }

  return (
    <>
      {!synced && <div className="sync-badge">未同步</div>}
      {page}
    </>
  );
}
