import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const path='preview/sample.json';
test('sample uses real Kana metadata, including language availability distinct from names',()=>{
  assert.ok(fs.existsSync(path), 'Missing read-only sample');
  const {books,source,date}=JSON.parse(fs.readFileSync(path));
  assert.equal(source,'https://api.vndb.org/kana/vn');
  assert.ok(Date.parse(date));
  assert.ok(books.length>=18);
  assert.equal(books.length,new Set(books.map(b=>b.id)).size);
  assert.ok(books.every(b=>b.id.match(/^v[0-9]+$/)&&b.title&&b.dev&&b.released&&Array.isArray(b.tags)));
  assert.ok(books.every(b=>Number.isInteger(b.votes)&&b.rating<=100&&b.rating>10&&Array.isArray(b.languages)));
  assert.ok(books.some(b=>b.id==='v2002' && b.title==='命运石之门'));
  assert.ok(books.some(b=>!b.languages.includes('zh-Hans')));
});
test('cover thumbnails are available offline and have low VNDB content flags',()=>{
  assert.ok(fs.existsSync(path), 'Missing artwork list');
  const {books}=JSON.parse(fs.readFileSync(path));
  for(const b of books){
    assert.ok(b.cover?.startsWith('https://t.vndb.org/'));
    assert.ok(b.sexual<0.4 && b.violence<0.4);
    assert.ok(fs.statSync('preview/assets/'+b.id+'.jpg').size>1000);
  }
});
