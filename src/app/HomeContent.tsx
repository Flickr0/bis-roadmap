'use client'

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { semesterData, getCourseById, getOfficialPrerequisites, getOfficialUnlocks, getRoadmapNext, getRoadmapPrevious, getTotalCreditHours } from '@/data/courses'
import type { Course, CourseStatus } from '@/data/courses'
import { 
  Search, Moon, Sun, 
  BookOpen, CheckCircle, XCircle, Clock, Lock, Unlock,
  GraduationCap, X
} from 'lucide-react'

type ViewMode = 'roadmap' | 'table'
type Lang = 'ar' | 'en'
type Selection = string | null

export default function HomeContent() {
  const [lang, setLang] = useState<Lang>('ar')
  const [dark, setDark] = useState(false)
  const [selected, setSelected] = useState<Selection>(null)
  const [search, setSearch] = useState('')
  const [filterSemester, setFilterSemester] = useState<number | null>(null)
  const [viewMode, setViewMode] = useState<ViewMode>('roadmap')
  const [modalCourse, setModalCourse] = useState<Course | null>(null)
  const [zoom, setZoom] = useState(1)
  const [isMobile, setIsMobile] = useState(false)
  const [bottomSheetCourse, setBottomSheetCourse] = useState<Course | null>(null)
  const [sheetDragY, setSheetDragY] = useState(0)
  const sheetRef = useRef<HTMLDivElement>(null)
  const sheetStartY = useRef(0)

  const [courses, setCourses] = useState<Course[]>(() => {
    // Use localStorage for persistence with version validation
    if (typeof window !== 'undefined') {
      try {
        // Clean up old key
        localStorage.removeItem('bis-courses')
        const stored = localStorage.getItem('bis-progress')
        if (stored) {
          const parsed = JSON.parse(stored)
          if (parsed && parsed.version === 2 && Array.isArray(parsed.data)) {
            return parsed.data as Course[]
          }
          // Old version — clear
          localStorage.removeItem('bis-progress')
        }
      } catch {}
    }
    return semesterData.flatMap(s => s.courses)
  })

  const isRtl = lang === 'ar'

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  useEffect(() => {
    if (dark) document.documentElement.classList.add('dark')
    else document.documentElement.classList.remove('dark')
  }, [dark])

  // Save progress silently
  useEffect(() => {
    try { localStorage.setItem('bis-progress', JSON.stringify({ version: 2, data: courses })) } catch {}
  }, [courses])

  const semesters = useMemo(() => {
    const courseMap = new Map(courses.map(c => [c.id, c]))
    return semesterData.map(sem => ({
      ...sem,
      courses: sem.courses.map(c => {
        const updated = courseMap.get(c.id)
        return updated || c
      }) as Course[],
    }))
  }, [courses])

  const allCourses: Course[] = useMemo(() => semesters.flatMap(s => s.courses) as Course[], [semesters])
  const selectedCourse = selected ? allCourses.find((c: Course) => c.id === selected) : null

  const highlightMap = useMemo(() => {
    if (!selected || !selectedCourse) return null
    const directPrereqs = getOfficialPrerequisites(selected) || []
    const indirectPrereqs: string[] = []
    directPrereqs.forEach(preId => {
      const pre = getCourseById(preId)
      if (pre) {
        const grandParents = getOfficialPrerequisites(preId)
        grandParents.forEach(gp => {
          if (!directPrereqs.includes(gp)) indirectPrereqs.push(gp)
        })
      }
    })
    const unlocked = getOfficialUnlocks(selected) || []
    return { selected, directPrereqs, indirectPrereqs, unlocked }
  }, [selected, selectedCourse])

  const getHighlight = (courseId: string) => {
    if (!highlightMap) return 'default'
    if (highlightMap.selected === courseId) return 'selected'
    if (highlightMap.directPrereqs.includes(courseId)) return 'direct'
    if (highlightMap.indirectPrereqs.includes(courseId)) return 'indirect'
    if (highlightMap.unlocked.includes(courseId)) return 'unlocked'
    return 'faded'
  }

  const updateStatus = (courseId: string, status: CourseStatus) => {
    setCourses(prev => prev.map(c => c.id === courseId ? { ...c, status } : c))
    setModalCourse(prev => prev && prev.id === courseId ? { ...prev, status } : prev)
    setBottomSheetCourse(prev => prev && prev.id === courseId ? { ...prev, status } : prev)
  }

  const totalCH = useMemo(() => allCourses.reduce((s, c) => s + c.creditHours, 0), [allCourses])
  const completedCH = useMemo(() => allCourses.filter(c => c.status === 'completed').reduce((s, c) => s + c.creditHours, 0), [allCourses])
  const inProgressCH = useMemo(() => allCourses.filter(c => c.status === 'in_progress').reduce((s, c) => s + c.creditHours, 0), [allCourses])
  const totalLocked = useMemo(() => allCourses.filter(c => c.status === 'locked').length, [allCourses])
  const progressPct = totalCH > 0 ? Math.round((completedCH / totalCH) * 100) : 0

  const getCardColor = (status: CourseStatus, highlight: string) => {
    if (highlight === 'selected') return { bg: 'var(--green-bg)', border: 'var(--green)', text: 'var(--green)' }
    if (highlight === 'direct') return { bg: 'var(--blue-bg)', border: 'var(--blue)', text: 'var(--blue)' }
    if (highlight === 'indirect') return { bg: 'var(--purple-bg)', border: 'var(--purple)', text: 'var(--purple)' }
    if (highlight === 'unlocked') return { bg: 'var(--gold-bg)', border: 'var(--gold)', text: 'var(--gold)' }
    if (highlight === 'faded') return { bg: 'transparent', border: 'var(--border)', text: 'var(--muted)', opacity: 0.4 }
    if (status === 'completed') return { bg: 'var(--emerald-bg)', border: 'var(--emerald)', text: 'var(--emerald)' }
    if (status === 'in_progress') return { bg: 'var(--blue-bg)', border: 'var(--blue)', text: 'var(--blue)' }
    if (status === 'failed') return { bg: 'var(--red-bg)', border: 'var(--red)', text: 'var(--red)' }
    if (status === 'locked') return { bg: 'rgba(100,116,139,0.05)', border: 'var(--border)', text: 'var(--muted)', opacity: 0.5 }
    return { bg: 'var(--card)', border: 'var(--border)', text: 'var(--text)' }
  }

  const filteredCourses = useMemo(() => {
    return semesters.map(sem => ({
      ...sem,
      courses: sem.courses.filter(c => {
        const matchesSearch = !search || 
          c.code.toLowerCase().includes(search.toLowerCase()) ||
          c.arabicName.includes(search) ||
          c.englishName.toLowerCase().includes(search.toLowerCase())
        const matchesFilter = !filterSemester || c.semester === filterSemester
        return matchesSearch && matchesFilter
      }),
    }))
  }, [semesters, search, filterSemester])

  const t = useCallback((ar: string, en: string) => isRtl ? ar : en, [isRtl])

  const handleCourseTap = useCallback((courseId: string) => {
    if (isMobile) {
      if (selected === courseId) {
        setSelected(null)
        setBottomSheetCourse(null)
      } else {
        setSelected(courseId)
        setSheetDragY(0)
        const course = allCourses.find(c => c.id === courseId)
        if (course) setBottomSheetCourse(course)
      }
    } else {
      setSelected(courseId === selected ? null : courseId)
    }
  }, [isMobile, selected, allCourses])

  const closeBottomSheet = useCallback(() => {
    setSelected(null)
    setBottomSheetCourse(null)
  }, [])

  const handleSheetTouchStart = useCallback((e: React.TouchEvent) => {
    sheetStartY.current = e.touches[0].clientY
  }, [])

  const handleSheetTouchMove = useCallback((e: React.TouchEvent) => {
    const delta = e.touches[0].clientY - sheetStartY.current
    if (delta > 0) setSheetDragY(delta)
  }, [])

  const handleSheetTouchEnd = useCallback(() => {
    if (sheetDragY > 100) closeBottomSheet()
    else setSheetDragY(0)
  }, [sheetDragY, closeBottomSheet])

  const handleDoubleClick = useCallback((course: Course) => {
    if (!isMobile) setModalCourse(course)
  }, [isMobile])

  const prerequisiteNames = (courseId: string) => {
    const course = allCourses.find(c => c.id === courseId)
    if (!course || !course.prerequisites.length) return []
    return course.prerequisites.map(preId => {
      const pre = allCourses.find(c => c.id === preId)
      return pre ? { id: pre.id, name: isRtl ? pre.arabicName : pre.englishName, code: pre.code } : null
    }).filter(Boolean)
  }

  const unlockedNames = (courseId: string) => {
    const course = allCourses.find(c => c.id === courseId)
    if (!course || !course.unlocks.length) return []
    return course.unlocks.map(uid => {
      const u = allCourses.find(c => c.id === uid)
      return u ? { id: u.id, name: isRtl ? u.arabicName : u.englishName, code: u.code } : null
    }).filter(Boolean)
  }

  return (
    <div lang={isRtl ? 'ar' : 'en'} className={isRtl ? 'rtl' : 'ltr'} suppressHydrationWarning style={{ minHeight: '100vh', background: 'var(--bg)', position: 'relative' }}>
      
      {/* HEADER */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'var(--bg)',
        borderBottom: '1px solid var(--border)',
        padding: isMobile ? '10px 12px' : '12px 24px',
        backdropFilter: 'blur(12px)',
      }}>
        <div style={{ maxWidth: 1400, margin: '0 auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          {!isMobile && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <GraduationCap size={22} style={{ color: 'var(--green)' }} />
              <span style={{ fontSize: 18, fontWeight: 700, whiteSpace: 'nowrap' }}>
                {t('خريطة المسار', 'BIS Roadmap')}
              </span>
            </div>
          )}

          <div style={{ flex: 1, minWidth: isMobile ? 70 : 200, position: 'relative' }}>
            <Search size={isMobile ? 14 : 16} style={{ position: 'absolute', [isRtl ? 'right' : 'left']: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={isMobile ? '' : t('ابحث عن مقرر...', 'Search courses...')}
              style={{
                width: '100%', padding: isMobile ? '6px 28px' : '8px 36px', borderRadius: 10,
                border: '1px solid var(--border)', background: 'var(--card)',
                color: 'var(--text)', fontSize: isMobile ? 13 : 14, outline: 'none',
              }}
            />
            {search && (
              <button onClick={() => setSearch('')} style={{ position: 'absolute', [isRtl ? 'left' : 'right']: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', background: 'none', border: 'none', cursor: 'pointer' }}>
                <X size={isMobile ? 12 : 14} />
              </button>
            )}
          </div>

          <select
            value={filterSemester ?? ''}
            onChange={e => setFilterSemester(e.target.value ? Number(e.target.value) : null)}
            style={{
              padding: isMobile ? '6px 8px' : '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
              background: 'var(--card)', color: 'var(--text)', fontSize: isMobile ? 12 : 13, cursor: 'pointer',
              outline: 'none', width: isMobile ? 42 : 'auto',
            }}
          >
            <option value="">{isMobile ? t('كل', 'All') : t('كل الفصول', 'All Semesters')}</option>
            {[1,2,3,4,5,6,7,8].map(s => (
              <option key={s} value={s}>{isMobile ? s : t(`الفصل ${s}`, `Semester ${s}`)}</option>
            ))}
          </select>

          <button onClick={() => setViewMode(v => v === 'roadmap' ? 'table' : 'roadmap')} style={{
            padding: isMobile ? '6px 8px' : '8px 14px', borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--card)', color: 'var(--text)', fontSize: isMobile ? 11 : 13, cursor: 'pointer',
          }}>
            {isMobile ? (viewMode === 'roadmap' ? '📋' : '🗺️') : (viewMode === 'roadmap' ? t('جدول', 'Table') : t('خريطة', 'Roadmap'))}
          </button>

          <button onClick={() => setLang(l => l === 'ar' ? 'en' : 'ar')} style={{
            padding: isMobile ? '6px 6px' : '8px 12px', borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--card)', color: 'var(--text)', fontSize: isMobile ? 11 : 13, cursor: 'pointer',
            fontWeight: 600,
          }}>
            {lang === 'ar' ? 'EN' : 'AR'}
          </button>

          <button onClick={() => setDark(d => !d)} style={{
            padding: isMobile ? 6 : 8, borderRadius: 10, border: '1px solid var(--border)',
            background: 'var(--card)', color: 'var(--text)', cursor: 'pointer',
            display: 'flex', alignItems: 'center',
          }}>
            {dark ? <Sun size={isMobile ? 14 : 16} /> : <Moon size={isMobile ? 14 : 16} />}
          </button>
        </div>
      </header>

      {/* MAIN — الجدول فقط، لا توجد إحصائيات أو تقدم */}
      <main style={{ 
        maxWidth: 1400, 
        margin: isMobile ? '8px auto' : '8px auto', 
        padding: isMobile ? '0 8px' : '0 24px',
        paddingBottom: isMobile && bottomSheetCourse ? '260px' : '32px',
        transition: 'padding-bottom 0.3s',
      }}>
        <div style={{ 
          transform: isMobile ? 'none' : `scale(${zoom})`, 
          transformOrigin: 'top center', 
          transition: 'transform 0.3s',
        }}>
          {viewMode === 'roadmap' ? (
            <RoadmapView
              semesters={filteredCourses}
              getHighlight={getHighlight}
              getCardColor={getCardColor}
              onClick={handleCourseTap}
              onDoubleClick={handleDoubleClick}
              selected={selected}
              lang={lang}
              highlightMap={highlightMap}
              isMobile={isMobile}
            />
          ) : (
            <TableView
              semesters={filteredCourses}
              getHighlight={getHighlight}
              getCardColor={getCardColor}
              onClick={handleCourseTap}
              onDoubleClick={handleDoubleClick}
              lang={lang}
              highlightMap={highlightMap}
              isMobile={isMobile}
            />
          )}
        </div>
        <style>{`@keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }`}</style>
      </main>

      {/* DESKTOP: Modal */}
      {!isMobile && (
        <AnimatePresence>
          {modalCourse && (
            <CourseModal
              course={modalCourse}
              lang={lang}
              onClose={() => setModalCourse(null)}
              onStatusChange={updateStatus}
              prerequisiteNames={prerequisiteNames(modalCourse.id)}
              unlockedNames={unlockedNames(modalCourse.id)}
              allCourses={allCourses}
              isRtl={isRtl}
            />
          )}
        </AnimatePresence>
      )}

      {/* MOBILE: Bottom Sheet */}
      {isMobile && bottomSheetCourse && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeBottomSheet}
            style={{ position: 'fixed', inset: 0, zIndex: 90, background: 'rgba(0,0,0,0.3)' }}
          />
          <motion.div
            ref={sheetRef}
            initial={{ y: '100%' }}
            animate={{ y: sheetDragY }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            onTouchStart={handleSheetTouchStart}
            onTouchMove={handleSheetTouchMove}
            onTouchEnd={handleSheetTouchEnd}
            style={{
              position: 'fixed', bottom: 0, left: 0, right: 0, zIndex: 100,
              background: 'var(--card)',
              borderTopLeftRadius: 20, borderTopRightRadius: 20,
              borderTop: '1px solid var(--border)',
              boxShadow: '0 -8px 30px rgba(0,0,0,0.1)',
              maxHeight: '65vh',
              padding: '12px 16px 24px',
              transform: `translateY(${sheetDragY}px)`,
              transition: sheetDragY > 0 ? 'none' : 'transform 0.3s',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 12 }}>
              <div style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--border)' }} />
            </div>
            <button onClick={closeBottomSheet} style={{
              position: 'absolute', top: 12, [isRtl ? 'left' : 'right']: 16,
              background: 'var(--bg)', border: 'none', borderRadius: 8,
              padding: 6, cursor: 'pointer', color: 'var(--muted)',
            }}>
              <X size={16} />
            </button>
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--green)', marginBottom: 2 }}>{bottomSheetCourse.code}</div>
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)', lineHeight: 1.3 }}>
                {isRtl ? bottomSheetCourse.arabicName : bottomSheetCourse.englishName}
              </div>
              {isRtl && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{bottomSheetCourse.englishName}</div>}
              {!isRtl && <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 2 }}>{bottomSheetCourse.arabicName}</div>}
              <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 6 }}>
                📊 {bottomSheetCourse.creditHours} {isRtl ? 'ساعة' : 'hrs'} • {isRtl ? ` الفصل ${bottomSheetCourse.semester}` : ` Semester ${bottomSheetCourse.semester}`}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
              {[
                { label: isRtl ? 'إكمال' : 'Complete', color: 'var(--emerald)', status: 'completed' as CourseStatus },
                { label: isRtl ? 'جاري' : 'Progress', color: 'var(--blue)', status: 'in_progress' as CourseStatus },
                { label: isRtl ? 'راسب' : 'Failed', color: 'var(--red)', status: 'failed' as CourseStatus },
              ].map(btn => (
                <button key={btn.status} onClick={() => updateStatus(bottomSheetCourse.id, btn.status)} style={{
                  padding: '4px 12px', borderRadius: 8, border: bottomSheetCourse.status === btn.status ? `2px solid ${btn.color}` : '1px solid var(--border)',
                  background: bottomSheetCourse.status === btn.status ? `${btn.color}20` : 'var(--bg)',
                  color: bottomSheetCourse.status === btn.status ? btn.color : 'var(--muted)',
                  fontSize: 11, fontWeight: 600, cursor: 'pointer',
                }}>
                  {btn.label}
                </button>
              ))}
            </div>
            <SheetSection title={isRtl ? '📋 المتطلبات الرسمية' : '📋 Prerequisites'} color="var(--blue)" emptyMsg={isRtl ? 'لا يوجد' : 'None'}>
              {bottomSheetCourse.prerequisites.map(preId => {
                const p = allCourses.find(c => c.id === preId)
                return p ? <SheetChip key={p.id} label={`${p.code}`} sub={isRtl ? p.arabicName : p.englishName} color="var(--blue)" /> : null
              })}
            </SheetSection>
            {(() => {
              const indPre = getOfficialPrerequisites(bottomSheetCourse.id).filter((id: string) => !bottomSheetCourse.prerequisites.includes(id))
              return indPre.length > 0 ? (
                <SheetSection title={isRtl ? '🔮 غير مباشر' : '🔮 Indirect'} color="var(--purple)" emptyMsg="">
                  {indPre.map((id: string) => {
                    const p = allCourses.find(c => c.id === id)
                    return p ? <SheetChip key={p.id} label={p.code} sub="" color="var(--purple)" /> : null
                  })}
                </SheetSection>
              ) : null
            })()}
            <SheetSection title={isRtl ? '🔓 يفتح هذا المقرر' : '🔓 Unlocks'} color="var(--gold)" emptyMsg={isRtl ? 'لا يفتح مقررات' : 'No unlocks'}>
              {bottomSheetCourse.unlocks.map(uid => {
                const u = allCourses.find(c => c.id === uid)
                return u ? <SheetChip key={u.id} label={`${u.code}`} sub={isRtl ? u.arabicName : u.englishName} color="var(--gold)" /> : null
              })}
            </SheetSection>
          </motion.div>
        </>
      )}
    </div>
  )
}

function SheetSection({ title, color, children, emptyMsg }: { title: string; color: string; children: React.ReactNode; emptyMsg: string }) {
  const childArray = React.Children.toArray(children)
  return (
    <div style={{ marginBottom: 10 }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text)', marginBottom: 4 }}>{title}</div>
      {childArray.length > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{children}</div>
      ) : (
        <div style={{ fontSize: 12, color: 'var(--muted)' }}>{emptyMsg}</div>
      )}
    </div>
  )
}

function SheetChip({ label, sub, color }: { label: string; sub: string; color: string }) {
  return (
    <div style={{ padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 600, background: `${color}15`, color, border: `1px solid ${color}30` }}>
      {label}{sub ? ` · ${sub.substring(0, 18)}` : ''}
    </div>
  )
}

// ===== ROADMAP VIEW =====
function RoadmapView({ semesters, getHighlight, getCardColor, onClick, onDoubleClick, selected, lang, highlightMap, isMobile }: any) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(140px, 1fr))' : 'repeat(auto-fill, minmax(170px, 1fr))', gap: isMobile ? 8 : 16 }}>
      {semesters.filter((s: any) => s.courses.length > 0).map((sem: any) => (
        <div key={sem.id} style={{ background: 'var(--card)', borderRadius: isMobile ? 12 : 16, border: '1px solid var(--border)', padding: isMobile ? 10 : 16, boxShadow: 'var(--shadow)' }}>
          <div style={{ textAlign: 'center', marginBottom: isMobile ? 8 : 14, paddingBottom: isMobile ? 8 : 12, borderBottom: '2px solid var(--green)' }}>
            <div style={{ fontSize: isMobile ? 9 : 11, fontWeight: 600, color: 'var(--muted)', marginBottom: 2 }}>
              {sem.name || (lang === 'ar' ? `المستوى ${Math.ceil(sem.id / 2)}` : `Level ${Math.ceil(sem.id / 2)}`)}
            </div>
            <div style={{ fontSize: isMobile ? 12 : 14, fontWeight: 700, color: 'var(--text)' }}>
              {lang === 'ar' ? `الفصل ${sem.id}` : `Sem ${sem.id}`}
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: isMobile ? 4 : 8 }}>
            {sem.courses.map((course: Course) => {
              const hl = getHighlight(course.id)
              const colors = getCardColor(course.status, hl)
              const isSelected = selected === course.id
              return (
                <motion.div
                  key={course.id}
                  layout={!isMobile}
                  whileHover={isMobile ? {} : { scale: 1.03, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => onClick(course.id)}
                  onDoubleClick={() => onDoubleClick && onDoubleClick(course)}
                  style={{
                    padding: isMobile ? '6px 8px' : '10px 12px', borderRadius: isMobile ? 8 : 12,
                    background: colors.bg || 'var(--card)',
                    border: `1.5px solid ${isSelected ? 'var(--green)' : (colors.border || 'var(--border)')}`,
                    cursor: 'pointer', position: 'relative',
                    transition: 'all 0.2s',
                    opacity: hl === 'faded' && !isSelected ? 0.4 : 1,
                    boxShadow: isSelected ? '0 0 0 2px var(--green), 0 4px 12px rgba(34,197,94,0.2)' : 'none',
                  }}
                >
                  <div style={{ fontSize: isMobile ? 9 : 11, fontWeight: 700, color: colors.text || 'var(--text)', marginBottom: 1 }}>{course.code}</div>
                  <div style={{ fontSize: isMobile ? 10 : 12, fontWeight: 500, color: colors.text || 'var(--text)', lineHeight: 1.2 }}>
                    {lang === 'ar' ? course.arabicName : course.englishName}
                  </div>
                  <div style={{ fontSize: isMobile ? 8 : 10, color: 'var(--muted)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 3 }}>
                    <BookOpen size={isMobile ? 8 : 10} /> {course.creditHours} {lang === 'ar' ? 'س' : 'hr'}
                  </div>
                </motion.div>
              )
            })}
          </div>
          <div style={{ marginTop: isMobile ? 8 : 12, paddingTop: isMobile ? 6 : 10, borderTop: '1px solid var(--border)', fontSize: isMobile ? 9 : 11, color: 'var(--muted)', textAlign: 'center' }}>
            {sem.courses.reduce((s: number, c: Course) => s + c.creditHours, 0)} CH
          </div>
        </div>
      ))}
    </div>
  )
}

// ===== TABLE VIEW =====
function TableView({ semesters, getHighlight, getCardColor, onClick, onDoubleClick, lang, highlightMap, isMobile }: any) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'separate', borderSpacing: '0 4px' }}>
        <thead>
          <tr>
            <th style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: 'var(--muted)', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>Code</th>
            <th style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: 'var(--muted)', textAlign: 'right', borderBottom: '1px solid var(--border)' }}>{lang === 'ar' ? 'الاسم' : 'Name'}</th>
            <th style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: 'var(--muted)', textAlign: 'center', borderBottom: '1px solid var(--border)' }}>CH</th>
            <th style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: 'var(--muted)', textAlign: 'center', borderBottom: '1px solid var(--border)' }}>{lang === 'ar' ? 'الفصل' : 'Sem'}</th>
            <th style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 10 : 12, fontWeight: 600, color: 'var(--muted)', textAlign: 'center', borderBottom: '1px solid var(--border)' }}>{lang === 'ar' ? 'الحالة' : 'Status'}</th>
          </tr>
        </thead>
        <tbody>
          {semesters.map((sem: any) => (
            sem.courses.map((course: Course) => {
              const hl = getHighlight(course.id)
              const colors = getCardColor(course.status, hl)
              return (
                <motion.tr key={course.id} whileHover={isMobile ? {} : { scale: 1.005 }} onClick={() => onClick(course.id)} onDoubleClick={() => onDoubleClick && onDoubleClick(course)}
                  style={{ background: colors.bg || 'var(--card)', border: `1px solid ${colors.border || 'var(--border)'}`, borderRadius: 10, opacity: hl === 'faded' ? 0.4 : 1, cursor: 'pointer', transition: 'all 0.2s' }}>
                  <td style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 11 : 13, fontWeight: 700, color: colors.text || 'var(--text)' }}>{course.code}</td>
                  <td style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 11 : 13, color: colors.text || 'var(--text)' }}>{lang === 'ar' ? course.arabicName : course.englishName}</td>
                  <td style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 11 : 13, textAlign: 'center', color: colors.text || 'var(--text)' }}>{course.creditHours}</td>
                  <td style={{ padding: isMobile ? '6px 8px' : '10px 14px', fontSize: isMobile ? 11 : 13, textAlign: 'center', color: colors.text || 'var(--text)' }}>{sem.id}</td>
                  <td style={{ padding: isMobile ? '6px 8px' : '10px 14px', textAlign: 'center' }}>
                    <span style={{
                      padding: isMobile ? '2px 6px' : '3px 10px', borderRadius: 999, fontSize: isMobile ? 9 : 11, fontWeight: 600,
                      background: course.status === 'completed' ? 'var(--emerald-bg)' : course.status === 'in_progress' ? 'var(--blue-bg)' : course.status === 'failed' ? 'var(--red-bg)' : course.status === 'locked' ? 'rgba(100,116,139,0.1)' : 'rgba(100,116,139,0.1)',
                      color: course.status === 'completed' ? 'var(--emerald)' : course.status === 'in_progress' ? 'var(--blue)' : course.status === 'failed' ? 'var(--red)' : 'var(--muted)',
                    }}>
                      {lang === 'ar' ? (course.status === 'completed' ? 'مكتمل' : course.status === 'in_progress' ? 'جاري' : course.status === 'failed' ? 'راسب' : course.status === 'locked' ? 'مقفل' : 'متاح') : (course.status.charAt(0).toUpperCase() + course.status.slice(1).replace('_', ' '))}
                    </span>
                  </td>
                </motion.tr>
              )
            })
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ===== COURSE MODAL (Desktop) =====
function CourseModal({ course, lang, onClose, onStatusChange, prerequisiteNames, unlockedNames, allCourses, isRtl }: any) {
  const [statusUpdating, setStatusUpdating] = useState(false)
  const handleStatus = (status: CourseStatus) => { setStatusUpdating(true); onStatusChange(course.id, status); setTimeout(() => setStatusUpdating(false), 300) }
  const directPreList = course.prerequisites || []
  const unlockedIds = getOfficialUnlocks(course.id) || []
  const unlockedCourses = unlockedIds.map((id: string) => allCourses.find((c: Course) => c.id === id)).filter(Boolean)
  const roadmapNextIds = getRoadmapNext(course.id) || []
  const roadmapNextCourses = roadmapNextIds.map((id: string) => allCourses.find((c: Course) => c.id === id)).filter(Boolean)
  const roadmapPrevIds = getRoadmapPrevious(course.id) || []
  const roadmapPrevCourses = roadmapPrevIds.map((id: string) => allCourses.find((c: Course) => c.id === id)).filter(Boolean)
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 100, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20, backdropFilter: 'blur(4px)' }}>
      <motion.div initial={{ scale: 0.9, opacity: 0, y: 20 }} animate={{ scale: 1, opacity: 1, y: 0 }} exit={{ scale: 0.9, opacity: 0, y: 20 }} transition={{ type: 'spring', damping: 25, stiffness: 300 }} onClick={e => e.stopPropagation()} style={{ background: 'var(--card)', borderRadius: 20, border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)', maxWidth: 520, width: '100%', padding: 32, maxHeight: '90vh', overflow: 'auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--green)', marginBottom: 2 }}>{course.code}</div>
            <h2 style={{ fontSize: 20, fontWeight: 700, color: 'var(--text)', margin: 0 }}>{lang === 'ar' ? course.arabicName : course.englishName}</h2>
            {lang === 'ar' && <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 2 }}>{course.englishName}</div>}
            {lang === 'en' && <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 2 }}>{course.arabicName}</div>}
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)', padding: 4 }}><X size={20} /></button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 24 }}>
          <ModalInfo label={lang === 'ar' ? 'الساعات' : 'Credits'} value={`${course.creditHours} ${lang === 'ar' ? 'ساعة' : 'hrs'}`} />
          <ModalInfo label={lang === 'ar' ? 'الفصل' : 'Semester'} value={lang === 'ar' ? `الفصل ${course.semester}` : `Semester ${course.semester}`} />
          <ModalInfo label={lang === 'ar' ? 'القسم' : 'Dept'} value={lang === 'ar' ? (course.department === 'University Requirement' ? 'متطلب جامعة' : course.department === 'Accounting' ? 'محاسبة' : course.department === 'Management' ? 'إدارة' : course.department === 'Economics' ? 'اقتصاد' : course.department === 'Mathematics' ? 'رياضيات' : 'نظم معلومات') : course.department} />
          <ModalInfo label={lang === 'ar' ? 'المستوى' : 'Level'} value={`${Math.ceil(course.semester / 2)}`} />
          <ModalInfo label={lang === 'ar' ? 'الحالة' : 'Status'} value={lang === 'ar' ? (course.status === 'completed' ? 'مكتمل ✅' : course.status === 'in_progress' ? 'قيد التنفيذ ⏳' : course.status === 'failed' ? 'راسب ❌' : course.status === 'locked' ? 'مقفل 🔒' : 'متاح 🔓') : (course.status.charAt(0).toUpperCase() + course.status.slice(1).replace('_', ' '))} />
        </div>
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: 'var(--text)' }}>📋 {lang === 'ar' ? 'المتطلبات الرسمية (للتسجيل)' : 'Official Prerequisites'}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {directPreList.length > 0 ? directPreList.map((preId: string) => { const p = allCourses.find((c: Course) => c.id === preId); return p ? <span key={p.id} style={{ padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500, background: 'var(--blue-bg)', color: 'var(--blue)', border: '1px solid rgba(59,130,246,0.2)' }}>{p.code} - {lang === 'ar' ? p.arabicName : p.englishName}</span> : null }) : <span style={{ fontSize: 13, color: 'var(--muted)' }}>{lang === 'ar' ? 'لا يوجد متطلبات رسمية' : 'No official prerequisites'}</span>}
          </div>
        </div>
        <div style={{ marginBottom: 16 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: 'var(--text)' }}>🔓 {lang === 'ar' ? 'يفتح هذا المقرر (رسمي)' : 'Unlocks'}</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {unlockedCourses.length > 0 ? unlockedCourses.map((u: any) => <span key={u.id} style={{ padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 500, background: 'var(--gold-bg)', color: 'var(--gold)', border: '1px solid rgba(245,158,11,0.2)' }}>{u.code} - {lang === 'ar' ? u.arabicName : u.englishName}</span>) : <span style={{ fontSize: 13, color: 'var(--muted)' }}>{lang === 'ar' ? 'لا يفتح مقررات رسمية' : 'No official unlocks'}</span>}
          </div>
        </div>
        <div style={{ marginBottom: 24 }}>
          <h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 8, color: 'var(--text)' }}>🗺️ {lang === 'ar' ? 'المسار الأكاديمي' : 'Roadmap'}</h3>
          {roadmapNextCourses.length > 0 && <div style={{ marginBottom: 6 }}><div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>{lang === 'ar' ? '→ يتبعه:' : '→ Leads to:'}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{roadmapNextCourses.map((u: any) => <span key={u.id} style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 500, background: 'rgba(100,116,139,0.1)', color: 'var(--muted)', border: '1px dashed var(--muted)' }}>{u.code}</span>)}</div></div>}
          {roadmapPrevCourses.length > 0 && <div><div style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>{lang === 'ar' ? '← يسبقه:' : '← Preceded by:'}</div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>{roadmapPrevCourses.map((u: any) => <span key={u.id} style={{ padding: '3px 8px', borderRadius: 6, fontSize: 11, fontWeight: 500, background: 'rgba(100,116,139,0.1)', color: 'var(--muted)', border: '1px dashed var(--muted)' }}>{u.code}</span>)}</div></div>}
        </div>
        <div><h3 style={{ fontSize: 14, fontWeight: 600, marginBottom: 10, color: 'var(--text)' }}>{lang === 'ar' ? 'تحديث الحالة' : 'Update Status'}</h3>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {[
              { label: lang === 'ar' ? 'إكمال ✅' : 'Complete ✅', c: 'var(--emerald)', b: 'var(--emerald-bg)', s: 'completed' as CourseStatus },
              { label: lang === 'ar' ? 'قيد التنفيذ ⏳' : 'Progress ⏳', c: 'var(--blue)', b: 'var(--blue-bg)', s: 'in_progress' as CourseStatus },
              { label: lang === 'ar' ? 'راسب ❌' : 'Failed ❌', c: 'var(--red)', b: 'var(--red-bg)', s: 'failed' as CourseStatus },
            ].map(btn => <button key={btn.s} onClick={() => handleStatus(btn.s)} disabled={statusUpdating} style={{ padding: '8px 16px', borderRadius: 10, border: `1px solid ${btn.c}20`, background: btn.b, color: btn.c, fontSize: 13, fontWeight: 600, cursor: statusUpdating ? 'wait' : 'pointer' }}>{btn.label}</button>)}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function ModalInfo({ label, value }: { label: string; value: string }) {
  return <div style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--bg)', border: '1px solid var(--border)' }}><div style={{ fontSize: 11, color: 'var(--muted)', marginBottom: 2 }}>{label}</div><div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text)' }}>{value}</div></div>
}
