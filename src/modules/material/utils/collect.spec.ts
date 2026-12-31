import { collectMaterials, countChars } from './collect';

const file = { name: 'a.txt', text: '12345' };

test('붙여 넣은 글을 파일 앞에 둔다', () => {
  expect(collectMaterials(' 메모 ', [file])).toEqual([
    { name: '붙여 넣은 자료', text: '메모' },
    file,
  ]);
});
test('공백뿐인 글은 넣지 않는다', () => {
  expect(collectMaterials(' \n', [file])).toEqual([file]);
});
test('글자 수를 모두 더한다', () => {
  expect(countChars([file, file])).toBe(10);
});
