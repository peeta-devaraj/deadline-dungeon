import test from 'node:test'
import assert from 'node:assert/strict'
import {quests,start,move,scripted,resolve,seed} from '../public/game.mjs'
for(const [id,q] of quests.entries()){
  test(q.feature+' seed '+seed+' same strike, opposite outcomes',()=>{
    const run = actions=>actions.reduce((g,a)=>move(g,a,undefined,q.events[0]),start(id,q.promise))
    const a=run(['Build','Build','Cut']), b=run(['Build','Test','Cut'])
    assert.deepEqual(scripted(a),scripted(b))
    assert.equal(resolve(a,scripted(a)),'collapsed')
    assert.equal(resolve(b,scripted(b)),'survived')
    assert.equal(move(a,'Test'),a)
  })
}
test('no premature launch, wasted tests or cutting the promise',()=>{
  const game=move(start(0,'hello'),'Test',0,'disconnect')
  assert.throws(()=>resolve(game,scripted(game)))
  assert.equal(move(game,'Test',0,'disconnect'),game)
  assert.equal(move(game,'Cut'),game)
})
