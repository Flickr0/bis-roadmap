export type CourseStatus = 'locked' | 'available' | 'in_progress' | 'completed' | 'failed'

export interface Course {
  id: string
  code: string
  arabicName: string
  englishName: string
  creditHours: number
  semester: number
  level: number
  department: string
  prerequisites: string[]       // official prerequisites (registration)
  unlocks: string[]             // generated from official prerequisites
  roadmapConnections: string[]  // academic roadmap connections (visual only)
  roadmapConnectedFrom: string[] // reverse of roadmapConnections
  status: CourseStatus
}

export interface Semester {
  id: number
  name: string
  courses: Course[]
}

// ═══════════════════════════════════════════════════
// SYSTEM 1: OFFICIAL PREREQUISITES (source of truth)
// Used for: registration validation
// ═══════════════════════════════════════════════════
const officialPrereqs: Record<string, string[]> = {
  // University Requirements
  'UR111': [], 'UR121': [], 'UR122': [], 'UR123': [],
  'UR211': [], 'UR221': [], 'UR311': [], 'UR321': [],
  'UR411': [], 'UR421': [],
  // Accounting
  'ACC112': [], 'ACC124': ['ACC112'], 'ACC212': ['ACC124'],
  'ACC222': ['ACC124'], 'ACC312': ['ACC124'],
  'ACC322': ['ACC124'], 'ACC412': ['ACC312'],
  // Management
  'MGT113': [], 'MGT125': [], 'MGT213': ['MGT113'],
  'MGT223': ['MGT113'], 'MGT313': [], 'MGT323': [],
  // Economics
  'ECO114': [], 'ECO126': ['ECO114'],
  // Mathematics & Statistics
  'MAT115': [], 'STAT214': [],
  // BIS
  'BIS116': [], 'BIS127': [], 'BIS215': [],
  'BIS224': [], 'BIS225': [],
  'BIS314': ['BIS215'], 'BIS315': ['BIS215'],
  'BIS324': ['BIS225'], 'BIS325': ['MAT115'],
  'BIS413': ['BIS215'], 'BIS414': [],
  'BIS415': ['BIS315'], 'BIS422': [],
  'BIS423': [], 'BIS424': [],
}

// ═══════════════════════════════════════════════════
// SYSTEM 2: ACADEMIC ROADMAP CONNECTIONS (visual only)
// Used for: showing the recommended learning path
// NOT official prerequisites — just academic flow
// ═══════════════════════════════════════════════════
const roadmapConnections: Record<string, string[]> = {
  // Semester 1 → Semester 2
  'ACC112': ['ACC124'],                         // Accounting 1 → Accounting 2
  'MGT113': ['MGT125'],                         // Management → Org Behavior
  'ECO114': ['ECO126'],                         // Economics → Money & Banking
  'BIS116': ['BIS127'],                         // Computer Fundamentals → OS

  // Semester 2 → Semester 3
  'ACC124': ['ACC212', 'ACC312'],               // Accounting 2 → Intermediate 1 + Cost
  'BIS127': ['BIS215'],                         // OS → IS Fundamentals

  // Semester 3 → Semester 4
  'ACC212': ['ACC222'],                         // Intermediate 1 → Intermediate 2
  'MGT213': ['MGT223'],                         // Operations → Marketing
  'BIS215': ['BIS224', 'BIS225', 'BIS314', 'BIS315'],  // IS Fundamentals → all BIS paths

  // Semester 4 → Semester 5
  'BIS224': ['BIS324'],                         // Programming 1 → Programming 2
  'BIS225': ['BIS415'],                         // SAD1 → SAD2

  // Semester 5 → Semester 6
  'ACC312': ['ACC412'],                         // Cost → Managerial
  'BIS314': ['BIS413'],                         // DB → MIS
  'BIS315': ['BIS415'],                         // SAD2 → (consolidated)

  // Semester 6 → Semester 7
  'ACC322': ['ACC412'],                         // Auditing → Managerial
  'BIS324': ['BIS415'],                         // Programming 2 → (consolidated)
  'BIS325': ['BIS422'],                         // Operations Research → DSS

  // Semester 7 → Semester 8
  'BIS415': ['BIS423'],                         // SAD2 → Graduation Project
  'ACC412': [], 'BIS414': [], 'UR411': [],

  // Semester 8
  'BIS422': ['BIS423'],                         // DSS → Graduation Project
  'BIS424': [], 'UR421': [],
}

// ══════════════════════════════════════
// COURSE CATALOG
// ══════════════════════════════════════
const rawCourses = [
  // ═══ Sem 1: المستوى 1 - الفصل 1 ═══
  { id: 'UR111', code: 'UR 111', arabicName: 'العقيدة الإسلامية والأخلاق', englishName: 'Islamic Creed and Ethics', creditHours: 1, semester: 1, level: 1, department: 'University Requirement' },
  { id: 'ACC112', code: 'ACC 112', arabicName: 'مبادئ المحاسبة 1', englishName: 'Principles of Accounting I', creditHours: 3, semester: 1, level: 1, department: 'Accounting' },
  { id: 'MGT113', code: 'MGT 113', arabicName: 'مبادئ إدارة الاعمال', englishName: 'Principles of Management', creditHours: 3, semester: 1, level: 1, department: 'Management' },
  { id: 'ECO114', code: 'ECO 114', arabicName: 'مبادئ الاقتصاد', englishName: 'Principles of Economics', creditHours: 3, semester: 1, level: 1, department: 'Economics' },
  { id: 'MAT115', code: 'MAT 115', arabicName: 'رياضيات الأعمال', englishName: 'Business Mathematics', creditHours: 3, semester: 1, level: 1, department: 'Mathematics' },
  { id: 'BIS116', code: 'BIS 116', arabicName: 'أساسيات الحاسب', englishName: 'Computer Fundamentals', creditHours: 3, semester: 1, level: 1, department: 'BIS' },

  // ═══ Sem 2: المستوى 1 - الفصل 2 ═══
  { id: 'UR121', code: 'UR 121', arabicName: 'قرآن كريم', englishName: 'Holy Quran', creditHours: 1, semester: 2, level: 1, department: 'University Requirement' },
  { id: 'UR122', code: 'UR 122', arabicName: 'الفقه الإسلامي', englishName: 'Islamic Jurisprudence', creditHours: 1, semester: 2, level: 1, department: 'University Requirement' },
  { id: 'UR123', code: 'UR 123', arabicName: 'لغة أجنبية', englishName: 'Foreign Language', creditHours: 2, semester: 2, level: 1, department: 'University Requirement' },
  { id: 'ACC124', code: 'ACC 124', arabicName: 'مبادئ المحاسبة 2', englishName: 'Principles of Accounting II', creditHours: 3, semester: 2, level: 1, department: 'Accounting' },
  { id: 'MGT125', code: 'MGT 125', arabicName: 'السلوك الإداري', englishName: 'Organizational Behavior', creditHours: 3, semester: 2, level: 1, department: 'Management' },
  { id: 'ECO126', code: 'ECO 126', arabicName: 'نقود وبنوك', englishName: 'Money and Banking', creditHours: 3, semester: 2, level: 1, department: 'Economics' },
  { id: 'BIS127', code: 'BIS 127', arabicName: 'مقدمة في نظم التشغيل', englishName: 'Introduction to Operating Systems', creditHours: 3, semester: 2, level: 1, department: 'BIS' },

  // ═══ Sem 3: المستوى 2 - الفصل 1 ═══
  { id: 'UR211', code: 'UR 211', arabicName: 'السيرة النبوية', englishName: 'Prophetic Biography', creditHours: 1, semester: 3, level: 2, department: 'University Requirement' },
  { id: 'ACC212', code: 'ACC 212', arabicName: 'محاسبة متوسطة 1', englishName: 'Intermediate Accounting I', creditHours: 3, semester: 3, level: 2, department: 'Accounting' },
  { id: 'MGT213', code: 'MGT 213', arabicName: 'إدارة الإنتاج والعمليات', englishName: 'Production & Operations Management', creditHours: 3, semester: 3, level: 2, department: 'Management' },
  { id: 'STAT214', code: 'STAT 214', arabicName: 'مبادئ الإحصاء', englishName: 'Principles of Statistics', creditHours: 3, semester: 3, level: 2, department: 'Mathematics' },
  { id: 'BIS215', code: 'BIS 215', arabicName: 'أساسيات نظم المعلومات', englishName: 'Information Systems Fundamentals', creditHours: 3, semester: 3, level: 2, department: 'BIS' },

  // ═══ Sem 4: المستوى 2 - الفصل 2 ═══
  { id: 'UR221', code: 'UR 221', arabicName: 'قرآن كريم', englishName: 'Holy Quran', creditHours: 1, semester: 4, level: 2, department: 'University Requirement' },
  { id: 'ACC222', code: 'ACC 222', arabicName: 'محاسبة متوسطة 2', englishName: 'Intermediate Accounting II', creditHours: 3, semester: 4, level: 2, department: 'Accounting' },
  { id: 'MGT223', code: 'MGT 223', arabicName: 'إدارة التسويق', englishName: 'Marketing Management', creditHours: 3, semester: 4, level: 2, department: 'Management' },
  { id: 'BIS224', code: 'BIS 224', arabicName: 'لغات البرمجة 1', englishName: 'Programming Languages I', creditHours: 3, semester: 4, level: 2, department: 'BIS' },
  { id: 'BIS225', code: 'BIS 225', arabicName: 'تحليل وتصميم نظم المعلومات 1', englishName: 'Systems Analysis and Design I', creditHours: 3, semester: 4, level: 2, department: 'BIS' },

  // ═══ Sem 5: المستوى 3 - الفصل 1 ═══
  { id: 'UR311', code: 'UR 311', arabicName: 'تفسير القرآن الكريم', englishName: 'Quranic Interpretation', creditHours: 1, semester: 5, level: 3, department: 'University Requirement' },
  { id: 'ACC312', code: 'ACC 312', arabicName: 'محاسبة التكاليف', englishName: 'Cost Accounting', creditHours: 3, semester: 5, level: 3, department: 'Accounting' },
  { id: 'MGT313', code: 'MGT 313', arabicName: 'إدارة مالية', englishName: 'Financial Management', creditHours: 3, semester: 5, level: 3, department: 'Management' },
  { id: 'BIS314', code: 'BIS 314', arabicName: 'قواعد البيانات', englishName: 'Database Systems', creditHours: 3, semester: 5, level: 3, department: 'BIS' },
  { id: 'BIS315', code: 'BIS 315', arabicName: 'تحليل وتصميم نظم المعلومات 2', englishName: 'Systems Analysis and Design II', creditHours: 3, semester: 5, level: 3, department: 'BIS' },

  // ═══ Sem 6: المستوى 3 - الفصل 2 ═══
  { id: 'UR321', code: 'UR 321', arabicName: 'قرآن كريم', englishName: 'Holy Quran', creditHours: 1, semester: 6, level: 3, department: 'University Requirement' },
  { id: 'ACC322', code: 'ACC 322', arabicName: 'مبادئ المراجعة', englishName: 'Principles of Auditing', creditHours: 3, semester: 6, level: 3, department: 'Accounting' },
  { id: 'MGT323', code: 'MGT 323', arabicName: 'إدارة الموارد البشرية', englishName: 'Human Resources Management', creditHours: 3, semester: 6, level: 3, department: 'Management' },
  { id: 'BIS324', code: 'BIS 324', arabicName: 'لغات البرمجة 2', englishName: 'Programming Languages II', creditHours: 3, semester: 6, level: 3, department: 'BIS' },
  { id: 'BIS325', code: 'BIS 325', arabicName: 'بحوث العمليات', englishName: 'Operations Research', creditHours: 3, semester: 6, level: 3, department: 'BIS' },

  // ═══ Sem 7: المستوى 4 - الفصل 1 ═══
  { id: 'UR411', code: 'UR 411', arabicName: 'حديث نبوي', englishName: 'Prophetic Hadith', creditHours: 1, semester: 7, level: 4, department: 'University Requirement' },
  { id: 'ACC412', code: 'ACC 412', arabicName: 'المحاسبة الإدارية', englishName: 'Managerial Accounting', creditHours: 3, semester: 7, level: 4, department: 'Accounting' },
  { id: 'BIS413', code: 'BIS 413', arabicName: 'نظم معلومات إدارية', englishName: 'Management Information Systems', creditHours: 3, semester: 7, level: 4, department: 'BIS' },
  { id: 'BIS414', code: 'BIS 414', arabicName: 'مقدمة في شبكات الحاسب', englishName: 'Introduction to Computer Networks', creditHours: 3, semester: 7, level: 4, department: 'BIS' },
  { id: 'BIS415', code: 'BIS 415', arabicName: 'لغات البرمجة 2', englishName: 'Programming Languages II', creditHours: 3, semester: 7, level: 4, department: 'BIS' },

  // ═══ Sem 8: المستوى 4 - الفصل 2 ═══
  { id: 'UR421', code: 'UR 421', arabicName: 'قرآن كريم', englishName: 'Holy Quran', creditHours: 1, semester: 8, level: 4, department: 'University Requirement' },
  { id: 'BIS422', code: 'BIS 422', arabicName: 'نظم دعم اتخاذ القرار', englishName: 'Decision Support Systems', creditHours: 3, semester: 8, level: 4, department: 'BIS' },
  { id: 'BIS423', code: 'BIS 423', arabicName: 'مشروع التخرج', englishName: 'Graduation Project', creditHours: 6, semester: 8, level: 4, department: 'BIS' },
  { id: 'BIS424', code: 'BIS 424', arabicName: 'أساسيات التجارة الإلكترونية', englishName: 'E-Commerce Fundamentals', creditHours: 3, semester: 8, level: 4, department: 'BIS' },
]

// ══════════════════════════════════════
// BUILD THE COMPLETE GRAPH
// ══════════════════════════════════════
function buildGraph(courses: typeof rawCourses): Course[] {
  // Initialize with official prereqs
  const courseMap = new Map<string, Course>()
  
  for (const c of rawCourses) {
    courseMap.set(c.id, {
      ...c,
      prerequisites: [...(officialPrereqs[c.id] || [])],
      unlocks: [],
      roadmapConnections: [...(roadmapConnections[c.id] || [])],
      roadmapConnectedFrom: [],
      status: (officialPrereqs[c.id] || []).length > 0 ? 'locked' : 'available',
    })
  }

  // Generate unlocks from official prerequisites
  courseMap.forEach((course) => {
    course.prerequisites.forEach(preId => {
      const pre = courseMap.get(preId)
      if (pre) pre.unlocks.push(course.id)
    })
  })

  // Generate reverse roadmap connections
  courseMap.forEach((course) => {
    course.roadmapConnections.forEach(nextId => {
      const next = courseMap.get(nextId)
      if (next) next.roadmapConnectedFrom.push(course.id)
    })
  })

  return Array.from(courseMap.values())
}

const courses = buildGraph(rawCourses)

// ══════════════════════════════════════
// GROUP BY SEMESTER
// ══════════════════════════════════════
const arabicSemesterNames = [
  '',
  'المستوى الأول - الفصل الأول',
  'المستوى الأول - الفصل الثاني',
  'المستوى الثاني - الفصل الأول',
  'المستوى الثاني - الفصل الثاني',
  'المستوى الثالث - الفصل الأول',
  'المستوى الثالث - الفصل الثاني',
  'المستوى الرابع - الفصل الأول',
  'المستوى الرابع - الفصل الثاني',
]

export const semesterData: Semester[] = []
for (let i = 1; i <= 8; i++) {
  const semesterCourses = courses.filter(c => c.semester === i)
  if (semesterCourses.length > 0) {
    semesterData.push({ id: i, name: arabicSemesterNames[i], courses: semesterCourses })
  }
}

// ══════════════════════════════════════
// HELPERS
// ══════════════════════════════════════
export function getCourseById(id: string): Course | undefined {
  return courses.find(c => c.id === id)
}

export function getAllCourses(): Course[] {
  return [...courses]
}

export function getOfficialPrerequisites(courseId: string): string[] {
  const course = getCourseById(courseId)
  if (!course) return []
  const direct = [...course.prerequisites]
  const indirect: string[] = []
  direct.forEach(preId => {
    const pre = getCourseById(preId)
    if (pre) {
      pre.prerequisites.forEach(gp => {
        if (!direct.includes(gp)) indirect.push(gp)
      })
    }
  })
  return [...direct, ...indirect]
}

export function getOfficialUnlocks(courseId: string): string[] {
  const course = getCourseById(courseId)
  if (!course) return []
  return [...course.unlocks]
}

export function getRoadmapNext(courseId: string): string[] {
  const course = getCourseById(courseId)
  if (!course) return []
  return [...course.roadmapConnections]
}

export function getRoadmapPrevious(courseId: string): string[] {
  const course = getCourseById(courseId)
  if (!course) return []
  return [...course.roadmapConnectedFrom]
}

export function getTotalCreditHours(): number {
  return courses.reduce((s, c) => s + c.creditHours, 0)
}
