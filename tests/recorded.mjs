import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {validate} from '../picker.mjs'

// Only replay the provider's selection. Historical outcomes used universal tests.
const file=readFileSync(new URL('../DD-02-results.jsonl',import.meta.url))
assert.equal(createHash('sha256').update(file).digest('hex'),
  'a989d1459e8d4f436d11db7a8b8ec319b6442b8401761b6dbe814f4c6a84ce76')
const records=file.toString().trim().split(/\r?\n/).map(line=>JSON.parse(line))
assert.equal(records[0].seed,1042)
export const fixtures=records.filter(r=>r.modelSelection).map(r=>{
  const input={id:0,promise:r.promise}
  assert.ok(validate(input,r.modelSelection))
  return {input,strike:{...r.modelSelection,source:'DD-02 fixture '+r.attempt}}
})
assert.deepEqual(fixtures.map(f=>f.strike.scenario),['disconnect','large-file'])
