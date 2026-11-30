import { RoomType } from '../../types/lookup.types';

export interface TermSeed {
  academicYear: number;
  semester: number;
  startDate: string;
  endDate: string;
  isCurrent?: boolean;
}

export const TERMS: TermSeed[] = [
  { academicYear: 2567, semester: 1, startDate: '2024-08-05', endDate: '2024-12-06' },
  { academicYear: 2567, semester: 2, startDate: '2025-01-06', endDate: '2025-05-02' },
  { academicYear: 2567, semester: 3, startDate: '2025-05-19', endDate: '2025-07-11' },
  { academicYear: 2568, semester: 1, startDate: '2025-08-04', endDate: '2025-12-05' },
  { academicYear: 2568, semester: 2, startDate: '2026-01-05', endDate: '2026-05-01' },
  { academicYear: 2568, semester: 3, startDate: '2026-05-18', endDate: '2026-07-10' },
  { academicYear: 2569, semester: 1, startDate: '2026-08-03', endDate: '2026-12-04', isCurrent: true },
  { academicYear: 2569, semester: 2, startDate: '2027-01-04', endDate: '2027-04-30' },
];

export const CURRICULA = [
  { code: 'BA-LA', nameTh: 'หลักสูตรศิลปศาสตรบัณฑิต', nameEn: 'Bachelor of Arts Program' },
  { code: 'BA-ENG', nameTh: 'หลักสูตรศิลปศาสตรบัณฑิต สาขาวิชาภาษาอังกฤษ', nameEn: 'B.A. in English' },
  {
    code: 'BA-ASIA',
    nameTh: 'หลักสูตรศิลปศาสตรบัณฑิต สาขาวิชาภาษาและวัฒนธรรมเอเชีย',
    nameEn: 'B.A. in Asian Languages and Cultures',
  },
  { code: 'BA-SOC', nameTh: 'หลักสูตรศิลปศาสตรบัณฑิต สาขาวิชาสังคมศาสตร์', nameEn: 'B.A. in Social Sciences' },
];

export const BRANCHES = [
  { code: 'GE', nameTh: 'หมวดวิชาศึกษาทั่วไป', nameEn: 'General Education' },
  { code: 'MAJOR', nameTh: 'หมวดวิชาเฉพาะ', nameEn: 'Major Courses' },
  { code: 'ELECT', nameTh: 'หมวดวิชาเลือกเสรี', nameEn: 'Free Electives' },
];

export const SUBJECT_GROUPS = [
  { code: 'ENG', nameTh: 'กลุ่มวิชาภาษาอังกฤษ', nameEn: 'English', color: '#2563EB' },
  { code: 'THA', nameTh: 'กลุ่มวิชาภาษาไทย', nameEn: 'Thai Language', color: '#D97706' },
  { code: 'EAS', nameTh: 'กลุ่มวิชาภาษาตะวันออก', nameEn: 'Eastern Languages', color: '#DC2626' },
  { code: 'WES', nameTh: 'กลุ่มวิชาภาษาตะวันตก', nameEn: 'Western Languages', color: '#7C3AED' },
  { code: 'HUM', nameTh: 'กลุ่มวิชามนุษยศาสตร์', nameEn: 'Humanities', color: '#059669' },
  { code: 'SOC', nameTh: 'กลุ่มวิชาสังคมศาสตร์', nameEn: 'Social Sciences', color: '#0891B2' },
];

type SubjectSeed = [
  codeTh: string,
  codeEn: string,
  nameTh: string,
  nameEn: string,
  credits: number,
  pattern: string,
  curriculum: string,
  branch: string,
  group: string,
];

export const SUBJECTS: SubjectSeed[] = [
  ['ศศภอ103', 'LAEN103', 'ภาษาอังกฤษระดับ 1', 'English Level I', 3, '2-2-5', 'BA-LA', 'GE', 'ENG'],
  ['ศศภอ104', 'LAEN104', 'ภาษาอังกฤษระดับ 2', 'English Level II', 3, '2-2-5', 'BA-LA', 'GE', 'ENG'],
  ['ศศภอ105', 'LAEN105', 'ภาษาอังกฤษระดับ 3', 'English Level III', 3, '2-2-5', 'BA-LA', 'GE', 'ENG'],
  ['ศศภอ106', 'LAEN106', 'ภาษาอังกฤษระดับ 4', 'English Level IV', 3, '2-2-5', 'BA-LA', 'GE', 'ENG'],
  [
    'ศศภอ180',
    'LAEN180',
    'ภาษาอังกฤษเพื่อวัตถุประสงค์ทางวิชาการ 1',
    'English for Academic Purposes I',
    2,
    '2-0-4',
    'BA-LA',
    'GE',
    'ENG',
  ],
  [
    'ศศภอ181',
    'LAEN181',
    'ภาษาอังกฤษเพื่อวัตถุประสงค์ทางวิชาการ 2',
    'English for Academic Purposes II',
    2,
    '2-0-4',
    'BA-LA',
    'GE',
    'ENG',
  ],
  [
    'ศศภท100',
    'LATH100',
    'ศิลปะการใช้ภาษาไทยเพื่อการสื่อสาร',
    'Art of Using Thai Language in Communication',
    3,
    '2-2-5',
    'BA-LA',
    'GE',
    'THA',
  ],
  ['ศศภท102', 'LATH102', 'การเขียนเชิงสร้างสรรค์', 'Creative Writing in Thai', 2, '2-0-4', 'BA-LA', 'GE', 'THA'],
  ['ศศภจ101', 'LACN101', 'ภาษาจีน 1', 'Chinese I', 3, '2-2-5', 'BA-LA', 'GE', 'EAS'],
  ['ศศภจ102', 'LACN102', 'ภาษาจีน 2', 'Chinese II', 3, '2-2-5', 'BA-LA', 'GE', 'EAS'],
  ['ศศภจ219', 'LACN219', 'การพูดภาษาจีน 4', 'Chinese Speaking IV', 2, '2-0-4', 'BA-LA', 'GE', 'EAS'],
  ['ศศภญ101', 'LAJP101', 'ภาษาญี่ปุ่น 1', 'Japanese I', 3, '2-2-5', 'BA-LA', 'GE', 'EAS'],
  ['ศศภก101', 'LAKR101', 'ภาษาเกาหลี 1', 'Korean I', 3, '2-2-5', 'BA-LA', 'GE', 'EAS'],
  ['ศศภฝ101', 'LAFR101', 'ภาษาฝรั่งเศส 1', 'French I', 3, '2-2-5', 'BA-LA', 'GE', 'WES'],
  ['ศศภย101', 'LAGE101', 'ภาษาเยอรมัน 1', 'German I', 3, '2-2-5', 'BA-LA', 'GE', 'WES'],
  ['ศศภส101', 'LASP101', 'ภาษาสเปน 1', 'Spanish I', 3, '2-2-5', 'BA-LA', 'GE', 'WES'],
  ['ศศมศ103', 'LAHU103', 'ศิลปวิจักษ์', 'Art Appreciation', 2, '2-0-4', 'BA-LA', 'GE', 'HUM'],
  ['ศศมศ104', 'LAHU104', 'ดนตรีวิจักษ์', 'Music Appreciation', 2, '2-0-4', 'BA-LA', 'GE', 'HUM'],
  ['ศศมศ135', 'LAHU135', 'ปรัชญาเบื้องต้น', 'Introduction to Philosophy', 3, '3-0-6', 'BA-LA', 'GE', 'HUM'],
  ['ศศสศ101', 'LASO101', 'มนุษย์กับสังคม', 'Man and Society', 2, '2-0-4', 'BA-LA', 'GE', 'SOC'],
  ['ศศสศ120', 'LASO120', 'จิตวิทยาทั่วไป', 'General Psychology', 3, '3-0-6', 'BA-LA', 'GE', 'SOC'],
  ['ศศสศ130', 'LASO130', 'กฎหมายในชีวิตประจำวัน', 'Law in Everyday Life', 2, '2-0-4', 'BA-LA', 'GE', 'SOC'],
  [
    'ศศภอ240',
    'LAEN240',
    'การเขียนภาษาอังกฤษเชิงวิชาการ',
    'Academic Writing in English',
    3,
    '3-0-6',
    'BA-ENG',
    'MAJOR',
    'ENG',
  ],
  [
    'ศศภอ250',
    'LAEN250',
    'การนำเสนอด้วยภาษาอังกฤษ',
    'Presentation Skills in English',
    3,
    '2-2-5',
    'BA-ENG',
    'MAJOR',
    'ENG',
  ],
  ['ศศภอ311', 'LAEN311', 'การแปลเบื้องต้น', 'Introduction to Translation', 3, '3-0-6', 'BA-ENG', 'MAJOR', 'ENG'],
  [
    'ศศภอ321',
    'LAEN321',
    'ภาษาศาสตร์ภาษาอังกฤษเบื้องต้น',
    'Introduction to English Linguistics',
    3,
    '3-0-6',
    'BA-ENG',
    'MAJOR',
    'ENG',
  ],
  ['ศศภอ351', 'LAEN351', 'ภาษาอังกฤษธุรกิจ', 'Business English', 3, '3-0-6', 'BA-ENG', 'MAJOR', 'ENG'],
  ['ศศภจ231', 'LACN231', 'การอ่านภาษาจีน', 'Chinese Reading', 3, '3-0-6', 'BA-ASIA', 'MAJOR', 'EAS'],
  ['ศศภญ211', 'LAJP211', 'การสนทนาภาษาญี่ปุ่น', 'Japanese Conversation', 3, '2-2-5', 'BA-ASIA', 'MAJOR', 'EAS'],
  ['ศศสศ240', 'LASO240', 'สังคมวิทยาเมือง', 'Urban Sociology', 3, '3-0-6', 'BA-SOC', 'ELECT', 'SOC'],
  ['ศศมศ210', 'LAHU210', 'ภาพยนตร์ศึกษา', 'Film Studies', 3, '3-0-6', 'BA-SOC', 'ELECT', 'HUM'],
];

type TeacherSeed = [
  code: string,
  titleTh: string,
  titleEn: string,
  firstTh: string,
  lastTh: string,
  firstEn: string,
  lastEn: string,
  group: string,
  maxWeeklyHours: number,
];

export const TEACHERS: TeacherSeed[] = [
  ['T001', 'ผศ.ดร.', 'Asst. Prof. Dr.', 'สมชาย', 'ใจดี', 'Somchai', 'Jaidee', 'ENG', 15],
  ['T002', 'รศ.ดร.', 'Assoc. Prof. Dr.', 'วิภาวรรณ', 'ศรีสุข', 'Wipawan', 'Srisuk', 'ENG', 12],
  ['T003', 'อ.ดร.', 'Dr.', 'ธนากร', 'วงศ์ใหญ่', 'Thanakorn', 'Wongyai', 'ENG', 15],
  ['T004', 'อ.', 'Aj.', 'พิมพ์ชนก', 'แก้วมณี', 'Pimchanok', 'Kaewmanee', 'ENG', 18],
  ['T005', 'อ.ดร.', 'Dr.', 'ไมเคิล', 'ทอมป์สัน', 'Michael', 'Thompson', 'ENG', 15],
  ['T006', 'ผศ.', 'Asst. Prof.', 'กิตติพงษ์', 'บุญมา', 'Kittipong', 'Boonma', 'THA', 15],
  ['T007', 'อ.', 'Aj.', 'จิราพร', 'สุขสวัสดิ์', 'Jiraporn', 'Suksawat', 'THA', 15],
  ['T008', 'ผศ.ดร.', 'Asst. Prof. Dr.', 'หลิว', 'เหว่ย', 'Liu', 'Wei', 'EAS', 15],
  ['T009', 'อ.', 'Aj.', 'ณัฐธิดา', 'รัตนวงศ์', 'Natthida', 'Rattanawong', 'EAS', 18],
  ['T010', 'อ.', 'Aj.', 'ยูกิ', 'ทานากะ', 'Yuki', 'Tanaka', 'EAS', 15],
  ['T011', 'อ.', 'Aj.', 'จียอน', 'คิม', 'Ji-yeon', 'Kim', 'EAS', 15],
  ['T012', 'อ.', 'Aj.', 'แคลร์', 'ดูบัวส์', 'Claire', 'Dubois', 'WES', 15],
  ['T013', 'อ.', 'Aj.', 'แดเนียล', 'เบคเกอร์', 'Daniel', 'Becker', 'WES', 15],
  ['T014', 'อ.', 'Aj.', 'มาเรีย', 'การ์เซีย', 'Maria', 'Garcia', 'WES', 15],
  ['T015', 'รศ.', 'Assoc. Prof.', 'ประเสริฐ', 'ทองคำ', 'Prasert', 'Thongkham', 'HUM', 12],
  ['T016', 'อ.ดร.', 'Dr.', 'วรวุฒิ', 'ชัยมงคล', 'Worawut', 'Chaimongkol', 'HUM', 15],
  ['T017', 'ผศ.ดร.', 'Asst. Prof. Dr.', 'ศิริพร', 'มีสุข', 'Siriporn', 'Meesuk', 'SOC', 15],
  ['T018', 'ผศ.ดร.', 'Asst. Prof. Dr.', 'อนุชา', 'พรหมมา', 'Anucha', 'Promma', 'SOC', 15],
];

// Seeded teacher accounts; each signs in as the instructor with this code
export const TEACHER_ACCOUNTS: Array<{ username: string; teacherCode: string }> = [
  { username: 'teacher01', teacherCode: 'T001' },
  { username: 'teacher02', teacherCode: 'T008' },
  { username: 'teacher03', teacherCode: 'T017' },
];

type ClassroomSeed = [
  code: string,
  nameTh: string,
  nameEn: string,
  buildingTh: string,
  buildingEn: string,
  capacity: number,
  type: RoomType,
];

const SW: [string, string] = ['อาคารสิริวิทยา', 'Siriwitthaya Building'];
const LA: [string, string] = ['อาคารคณะศิลปศาสตร์', 'Faculty of Liberal Arts Building'];

export const CLASSROOMS: ClassroomSeed[] = [
  ['SW-130', 'สิริวิทยา-130', 'Siriwitthaya 130', ...SW, 60, 'lecture'],
  ['SW-131', 'สิริวิทยา-131', 'Siriwitthaya 131', ...SW, 60, 'lecture'],
  ['SW-210', 'สิริวิทยา-210', 'Siriwitthaya 210', ...SW, 45, 'lecture'],
  ['SW-211', 'สิริวิทยา-211', 'Siriwitthaya 211', ...SW, 45, 'lecture'],
  ['SW-321', 'สิริวิทยา-321 คอมพิวเตอร์', 'Siriwitthaya 321 (Computer Lab)', ...SW, 50, 'computer'],
  ['SW-322', 'สิริวิทยา-322 คอมพิวเตอร์', 'Siriwitthaya 322 (Computer Lab)', ...SW, 50, 'computer'],
  ['SW-420', 'สิริวิทยา-420', 'Siriwitthaya 420', ...SW, 80, 'lecture'],
  ['SW-421', 'สิริวิทยา-421', 'Siriwitthaya 421', ...SW, 80, 'lecture'],
  ['SW-501', 'ห้องปฏิบัติการทางภาษา 1', 'Language Lab 1', ...SW, 40, 'language_lab'],
  ['SW-502', 'ห้องปฏิบัติการทางภาษา 2', 'Language Lab 2', ...SW, 40, 'language_lab'],
  ['LA-101', 'ห้องบรรยายรวม LA-101', 'Lecture Hall LA-101', ...LA, 150, 'lecture'],
  ['LA-205', 'ห้องสัมมนา LA-205', 'Seminar Room LA-205', ...LA, 35, 'meeting'],
  [
    'AD-301',
    'อาคารอำนวยการ ห้องประชุมใหญ่ชั้น 3',
    'Administration Building, Main Hall 3F',
    'อาคารอำนวยการ',
    'Administration Building',
    120,
    'meeting',
  ],
];

// [subject, class groups, grade levels, seats, weekly hours, left off the timetable]
type OfferingSeed = [
  code: string,
  groups: number,
  gradeLevels: number[],
  seats: number,
  hours: number,
  unscheduled?: boolean,
];

export const OFFERINGS: Record<string, OfferingSeed[]> = {
  '2568/1': [
    ['LAEN103', 3, [1], 40, 3],
    ['LAEN180', 3, [1, 4], 50, 3],
    ['LACN219', 1, [1, 2], 30, 3],
    ['LATH100', 2, [1], 45, 3],
    ['LAJP101', 1, [1], 35, 3],
    ['LAHU103', 1, [1, 2], 60, 2],
    ['LASO101', 2, [1], 60, 2],
    ['LAEN311', 1, [3], 30, 3],
    ['LAEN250', 1, [2], 30, 3],
    ['LAFR101', 1, [1, 2], 30, 3],
  ],
  '2568/2': [
    ['LAEN104', 3, [1, 2], 40, 3],
    ['LAEN181', 3, [1, 4], 50, 3],
    ['LACN102', 1, [1], 35, 3],
    ['LATH102', 1, [1, 2], 40, 2],
    ['LAJP101', 1, [1], 35, 3],
    ['LAHU104', 1, [1, 2], 60, 2],
    ['LASO130', 1, [1, 2], 60, 2],
    ['LAEN351', 1, [3, 4], 35, 3],
    ['LACN231', 1, [2, 3], 30, 3],
    ['LASP101', 1, [1, 2], 30, 3],
  ],
  '2569/1': [
    ['LAEN103', 4, [1], 40, 3],
    ['LAEN104', 2, [1, 2], 40, 3],
    ['LAEN105', 2, [2], 40, 3],
    ['LAEN180', 4, [1, 4], 50, 3],
    ['LACN219', 2, [1, 2], 30, 3],
    ['LATH100', 2, [1], 45, 3],
    ['LACN101', 1, [1], 35, 3],
    ['LAJP101', 2, [1], 35, 3],
    ['LAKR101', 1, [1, 2], 35, 3],
    ['LAFR101', 1, [1, 2], 30, 3],
    ['LAGE101', 1, [1, 2], 30, 3, true],
    ['LAHU103', 2, [1, 2], 60, 2],
    ['LAHU135', 1, [2, 3], 50, 3, true],
    ['LASO101', 2, [1], 60, 2],
    ['LASO120', 1, [2, 3], 60, 3],
    ['LAEN240', 1, [2], 35, 3],
    ['LAEN311', 1, [3], 30, 3],
    ['LAEN321', 1, [3], 30, 3, true],
    ['LAJP211', 1, [2], 25, 3, true],
    ['LASO240', 1, [3, 4], 40, 3, true],
  ],
  '2569/2': [
    ['LAEN104', 2, [1, 2], 40, 3, true],
    ['LAEN181', 2, [1, 4], 50, 3, true],
    ['LACN102', 1, [1], 35, 3, true],
    ['LATH102', 1, [1, 2], 40, 2, true],
    ['LAHU104', 1, [1, 2], 60, 2, true],
    ['LAEN250', 1, [2], 30, 3, true],
  ],
};

export const MALE_NAMES: Array<[string, string]> = [
  ['ธนพล', 'Thanapon'],
  ['กิตติพัฒน์', 'Kittiphat'],
  ['ณัฐวุฒิ', 'Nattawut'],
  ['ปิยะพงษ์', 'Piyapong'],
  ['วีรภัทร', 'Weerapat'],
  ['ภูมิพัฒน์', 'Phumiphat'],
  ['ชยพล', 'Chayapol'],
  ['ศุภกร', 'Supakorn'],
  ['อภิสิทธิ์', 'Apisit'],
  ['ธีรภัทร', 'Theeraphat'],
  ['พีรพล', 'Peerapol'],
  ['ณัฐพล', 'Nattapon'],
  ['จิรายุ', 'Jirayu'],
  ['ปกรณ์', 'Pakorn'],
  ['สมศักดิ์', 'Somsak'],
  ['ภานุวัฒน์', 'Panuwat'],
];

export const FEMALE_NAMES: Array<[string, string]> = [
  ['ณัฐธิดา', 'Natthida'],
  ['พิมพ์ชนก', 'Pimchanok'],
  ['ศิริพร', 'Siriporn'],
  ['กมลชนก', 'Kamonchanok'],
  ['ปวีณา', 'Paweena'],
  ['ชนิดา', 'Chanida'],
  ['อรอุมา', 'Ornuma'],
  ['สุพัตรา', 'Supattra'],
  ['ธนพร', 'Thanaporn'],
  ['กัญญาณัฐ', 'Kanyanat'],
  ['วรรณิภา', 'Wannipa'],
  ['ภัทรา', 'Pattra'],
  ['มณีรัตน์', 'Maneerat'],
  ['ปภาวรินทร์', 'Papawarin'],
  ['นภัสสร', 'Napatsorn'],
  ['ญาณิศา', 'Yanisa'],
];

export const LAST_NAMES: Array<[string, string]> = [
  ['ใจดี', 'Jaidee'],
  ['ศรีสุข', 'Srisuk'],
  ['วงศ์ใหญ่', 'Wongyai'],
  ['แก้วมณี', 'Kaewmanee'],
  ['บุญมา', 'Boonma'],
  ['สุขสวัสดิ์', 'Suksawat'],
  ['รัตนวงศ์', 'Rattanawong'],
  ['ทองคำ', 'Thongkham'],
  ['ชัยมงคล', 'Chaimongkol'],
  ['มีสุข', 'Meesuk'],
  ['พรหมมา', 'Promma'],
  ['ศรีวงศ์', 'Sriwong'],
  ['จันทร์เพ็ญ', 'Chanpen'],
  ['สายทอง', 'Saithong'],
  ['เพชรรัตน์', 'Phetcharat'],
  ['อินทร์แก้ว', 'Inkaew'],
  ['ปัญญาดี', 'Panyadee'],
  ['ทองดี', 'Thongdee'],
  ['สมบูรณ์', 'Somboon'],
  ['วิเศษสุข', 'Wisetsuk'],
];

export const RETURN_COMMENTS = [
  'กรุณาตรวจสอบคะแนนสอบกลางภาคของนักศึกษากลุ่มนี้อีกครั้ง คะแนนบางรายการสูงกว่าที่บันทึกในใบให้คะแนน',
  'Please double-check the attendance scores; several students exceed the number of sessions held.',
];
