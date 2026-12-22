// Count transport bytes before decoding. A split UTF-8 sequence is legal,
// but a replacement character introduced by a lossy decoder is not.
export class TooLarge extends Error {}

export async function readText(stream,limit){
  const chunks=[]
  let bytes=0
  for await(const chunk of stream){
    bytes+=chunk.byteLength
    if(bytes>limit)throw new TooLarge()
    chunks.push(chunk)
  }
  return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Buffer.concat(chunks,bytes))
}

// Both strike requests and the model's selection are flat scalar records.
// JSON.parse keeps only the last duplicate. Count separators outside string
// literals in the validated JSON to reject duplicates, including escaped keys.
export function parseRecord(text){
  const data=JSON.parse(text)
  if(!data||typeof data!=='object'||Array.isArray(data)||
     Object.values(data).some(v=>typeof v!=='string'&&typeof v!=='number')||
     text.replace(/"(?:[^"\\]|\\.)*"/g,'').split(':').length-1!==Object.keys(data).length)
    throw new SyntaxError('Invalid record')
  return data
}
