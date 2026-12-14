import { useState } from 'react';
import type { Client } from '../domain/types';
import { ClientList } from './ClientList';

// 底部弹出的命主选单：合盘选人、看盘时直接换人都用它。
export function ClientPicker(props: { title: string; clients: Client[]; onPick: (id: string) => void; onClose: () => void }) {
  const [query, setQuery] = useState('');
  return (
    <div className="modal-backdrop" onClick={props.onClose}>
      <div className="modal sheet" role="dialog" aria-label={props.title} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <strong>{props.title}</strong>
          <button type="button" className="link" onClick={props.onClose}>取消</button>
        </div>
        <div className="sheet-body">
          <input type="search" placeholder="搜称呼、干支、属相" value={query} onChange={(e) => setQuery(e.target.value)} />
          <ClientList clients={props.clients} query={query} onOpen={props.onPick} />
        </div>
      </div>
    </div>
  );
}
