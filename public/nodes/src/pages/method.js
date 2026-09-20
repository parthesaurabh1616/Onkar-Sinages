/* =========================================================================
   method.js (page) — one learning method, through W5's own view model.

   W5 publishes learningObjectDetail and a component that renders it; this
   page finds the record in a concept shard the store already loads, hands it
   to W5, and lays the result out. It reads pedagogy.learner_facing and
   nothing else, so a method that is not authorised has no page here - not an
   empty one, and not a "not available" one: the route simply has no record,
   exactly as for an id that never existed.

   A method is read, not declared against (W2's ruling), and it is not a
   revision target. W5's availability block says both, and this page offers no
   control of any kind.
   ========================================================================= */
import { h, owned } from '../core/dom.js';
import { href } from '../core/router.js';
import { card, empty, notice, badge, tierBadge, sourceQuote, kv, link } from '../ui/components.js';
import { pageHead, notFound, conceptName, PUBLIC, thirdPartyMethod, methodNotReproduced } from '../ui/parts.js';
import * as W5 from '../w5/pedagogy.js';

const W5UI = W5.components({ h, owned, badge, tierBadge, sourceQuote, kv, empty, notice, conceptName, link });

export async function render({ route, store }) {
  const id = route.param;
  const index = (store.shell.learning_objects || {})[id];
  if (!index || !index.concepts.length) {
    return notFound(`learning method ${id}`, ['Back to the syllabus', href('syllabus')]);
  }

  /* the record itself lives in each concept shard that carries the method */
  const shard = await store.concept(index.concepts[0]);
  const record = ((shard.pedagogy || {}).learner_facing || []).find(o => o.id === id);
  const vm = record ? W5.learningObjectDetail(record, { concepts: index.concepts }) : null;
  if (!vm) return notFound(`learning method ${id}`, ['Back to the syllabus', href('syllabus')]);

  return {
    title: vm.title,
    nav: 'syllabus',
    crumbs: [['Syllabus', href('syllabus')], [conceptName(index.concepts[0]), href('concept', index.concepts[0])],
             [owned('W5', 'span', null, vm.title)]],
    node: h('div', null,
      pageHead({ eyebrow: 'Learning method', title: vm.title, titleOwner: 'W5',
                 lede: 'A way of working, drawn from a source. It states no fact, asks nothing of you, and records nothing.' }),
      card({ testid: 'method-detail' }, W5UI.LearningObjectDetail(vm),
        PUBLIC && thirdPartyMethod(record) ? methodNotReproduced() : null)),
  };
}
