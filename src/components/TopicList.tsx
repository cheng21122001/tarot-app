import type { ReactNode } from 'react';
import type { Relation } from '../bazi/relations';
import { usePersist } from '../lib/usePersist';
import { relatedTo, TOPICS, type Topic, type TopicView } from '../topics/topics';
import { RelationItems, Terms } from './HintCard';

// 「要点」页：上面选看哪件事。选「全部」是整张盘的要点；选一件事，列出盘上该看的几处，再列和这几处有关的要点。
export function TopicList({ all, rels, view, note }: { all: ReactNode; rels: Relation[]; view: (t: Topic) => TopicView; note?: string }) {
  const [topic, setTopic] = usePersist<(typeof TOPICS)[number]>('guan-topic', TOPICS);
  const v = topic === '全部' ? null : view(topic);
  const near = v ? relatedTo(v, rels) : [];
  return (
    <>
      <div className="topics" role="group" aria-label="看哪件事">
        {TOPICS.map((t) => <button type="button" key={t} className={t === topic ? 'on' : ''} aria-pressed={t === topic} onClick={() => setTopic(t)}>{t}</button>)}
      </div>
      {!v ? all : (
        <section className="block rel-block" key={topic}>
          <h2>看哪里</h2>
          <RelationItems items={v.items} open />
          {near.length > 0 && (
            <>
              <h2 className="rel-next">这几处的牵连{note && <small>{note}</small>}</h2>
              <RelationItems items={near} />
            </>
          )}
          <Terms texts={[...v.items, ...near].flatMap((x) => [x.title, x.text])} limit={14} />
        </section>
      )}
    </>
  );
}
