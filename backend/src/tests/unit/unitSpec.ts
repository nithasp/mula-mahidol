import { buildSchema, parse as parseQuery, validate } from 'graphql';
import { depthLimit } from '../../graphql/depthLimit';
import { gradeOf, statsOf, totalOf, validateWeights } from '../../services/grading';
import { isSafeKey, safeFileName } from '../../services/storage/keys';
import { sniffDocument, sniffImage } from '../../services/storage/sniff';
import { toCsv } from '../../utils/csv';
import { likePattern } from '../../utils/text';
import { durationHours, fromMinutes, overlaps, toMinutes } from '../../utils/time';
import { PDF_FILE, PNG_PIXEL } from '../support/api';

describe('grading', () => {
  it('grades on the Mahidol scale at its boundaries', () => {
    expect(gradeOf(100)).toBe('A');
    expect(gradeOf(80)).toBe('A');
    expect(gradeOf(79.99)).toBe('B+');
    expect(gradeOf(65)).toBe('C+');
    expect(gradeOf(50)).toBe('D');
    expect(gradeOf(49.5)).toBe('F');
    expect(gradeOf(0)).toBe('F');
  });

  it('totals only a complete set of scores', () => {
    expect(totalOf({ attendance: 9.5, assignment: 18, midterm: 25.25, final: 30 })).toBe(82.75);
    expect(totalOf({ attendance: 9.5, assignment: 18, midterm: 25, final: null })).toBeNull();
  });

  it('summarises a class', () => {
    const stats = statsOf([
      { total: 90, grade: 'A' },
      { total: 70, grade: 'B' },
      { total: 40, grade: 'F' },
      { total: null, grade: null },
    ]);
    expect(stats.enrolled).toBe(4);
    expect(stats.graded).toBe(3);
    expect(stats.average).toBe(66.67);
    expect(stats.gpa).toBe(2.33);
    expect(stats.passRate).toBe(66.7);
    expect(stats.distribution.find((item) => item.grade === 'F')?.count).toBe(1);
  });

  it('requires whole-number weights that add up to 100', () => {
    expect(() => validateWeights({ attendance: 10, assignment: 20, midterm: 30, final: 40 })).not.toThrow();
    expect(() => validateWeights({ attendance: 10, assignment: 20, midterm: 30, final: 30 })).toThrow();
    expect(() => validateWeights({ attendance: 10.5, assignment: 19.5, midterm: 30, final: 40 })).toThrow();
  });
});

describe('GraphQL depth limit', () => {
  const schema = buildSchema('type Query { a: A } type A { b: B } type B { c: String }');

  it('refuses a selection nested deeper than allowed, fragments included', () => {
    expect(validate(schema, parseQuery('{ a { b { c } } }'), [depthLimit(3)]).length).toBe(0);
    expect(validate(schema, parseQuery('{ a { b { c } } }'), [depthLimit(2)]).length).toBe(1);
    expect(
      validate(schema, parseQuery('{ a { ...F } } fragment F on A { b { c } }'), [depthLimit(2)]).length,
    ).toBe(1);
  });
});

describe('time', () => {
  it('converts and compares clock times', () => {
    expect(toMinutes('08:30')).toBe(510);
    expect(fromMinutes(810)).toBe('13:30');
    expect(durationHours('08:30', '11:30')).toBe(3);
    expect(overlaps('09:00', '12:00', '11:00', '13:00')).toBeTrue();
    expect(overlaps('09:00', '12:00', '12:00', '13:00')).toBeFalse();
  });
});

describe('files', () => {
  it('reads the type from the bytes', () => {
    expect(sniffImage(PNG_PIXEL)?.contentType).toBe('image/png');
    expect(sniffImage(Buffer.from('GIF89a'))).toBeNull();
    expect(sniffDocument(PDF_FILE, 'report.docx')?.extension).toBe('pdf');
    expect(sniffDocument(Buffer.from('PK\u0003\u0004 word/document.xml'), 'a.docx')?.extension).toBe('docx');
    expect(sniffDocument(Buffer.from('PK\u0003\u0004 word/document.xml'), 'a.zip')).toBeNull();
  });

  it('keeps keys and names free of path tricks', () => {
    expect(isSafeKey('evaluations/1/abc/รายงาน.pdf')).toBeTrue();
    expect(isSafeKey('evaluations/../secrets')).toBeFalse();
    expect(isSafeKey('/absolute')).toBeFalse();
    expect(safeFileName('..\\..\\evil<>.pdf')).toBe('evil_.pdf');
    expect(safeFileName('รายงาน มคอ.5.pdf')).toBe('รายงาน มคอ.5.pdf');
  });
});

describe('text', () => {
  it('escapes LIKE wildcards in search text', () => {
    expect(likePattern('50%_off')).toBe('%50\\%\\_off%');
  });

  it('writes Excel-safe CSV', () => {
    const csv = toCsv(
      ['a', 'b'],
      [
        ['=1+1', 'x, "y"'],
        [null, 3],
      ],
    ).toString('utf8');
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(`'=1+1,"x, ""y"""`);
    expect(csv).toContain(',3\r\n');
  });
});
