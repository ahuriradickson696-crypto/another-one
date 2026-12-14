// Browser client for AVIU Learn (api/learn.js). Every call is a same-origin POST with the site header.

export type Role = 'student' | 'lecturer' | 'admin';
export type User = { id: string; name: string; email: string; role: Role; created: string };

export type ItemType = 'page' | 'video' | 'link';
export type Item = { id: string; type: ItemType; title: string; body: string; url: string; minutes: number };
export type Module = { id: string; title: string; items: Item[] };

export type CourseCard = {
  id: string; code: string; title: string; summary: string; published: boolean; lecturers: string[]; modules: number;
  enrolled?: boolean; teaching?: boolean; needsKey?: boolean; progress?: number;
};
export type Course = CourseCard & { description: string; lecturerIds: string[]; lecturerNames: string[]; modules: Module[]; enrolKey?: string };
export type GuestCourse = CourseCard & { description: string; needsKey: boolean; outline: { title: string; items: number }[] };

export type Announcement = { id: string; title: string; body: string; author: string; at: string; courseId?: string; courseCode?: string };
export type Submission = { userId: string; name: string; text: string; link: string; at: string; late: boolean; grade: number | null; feedback: string; gradedAt?: string; gradedBy?: string };
export type Assignment = { id: string; title: string; instructions: string; due: string; points: number; created: string; mine?: Submission | null };
export type QuizQuestion = { q: string; options: string[]; answer?: number; explain?: string };
export type QuizResult = { correct: boolean; answer: number; chosen: number | null; explain: string };
export type QuizAttempt = { at: string; correct: number; total: number; score: number; results: QuizResult[] };
export type Quiz = { id: string; title: string; instructions: string; maxAttempts: number; points: number; questions: QuizQuestion[]; created: string; attempts?: QuizAttempt[] };
export type Reply = { id: string; body: string; author: string; authorId: string; at: string };
export type Topic = Reply & { title: string; replies: Reply[] };

export type CourseView =
  | { role: 'guest'; course: GuestCourse }
  | {
      role: 'student' | 'teacher'; course: Course; students: number; progress: string[]; announcements: Announcement[];
      assignments: Assignment[]; quizzes: Quiz[]; topics: Topic[]; enrolKey?: string;
    };

export type GradeCell = { status: 'missing' | 'submitted' | 'graded'; score: number | null; late?: boolean; feedback?: string };
export type GradeColumn = { id: string; kind: 'assignment' | 'quiz'; title: string; points: number };
export type GradeRow = { cells: GradeCell[]; percent: number | null };

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

export async function call<T>(action: string, data: Record<string, unknown> = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch('/api/learn', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'AVIU-Learn' },
      body: JSON.stringify({ action, ...data }),
    });
  } catch {
    throw new ApiError(0, 'You appear to be offline. Check your connection and try again.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, (json as { error?: string }).error || 'Something went wrong. Please try again.');
  return json as T;
}

export const fmtDate = (iso: string, withTime = true) =>
  iso
    ? new Date(iso).toLocaleString('en-GB', withTime
        ? { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
        : { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

/** YouTube / Vimeo watch links become privacy-friendly embed links; anything else returns ''. */
export function embedUrl(url: string): string {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\.|^m\./, '');
    if (host === 'youtube.com' && u.searchParams.get('v')) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(u.searchParams.get('v') || '')}`;
    if (host === 'youtu.be') return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(u.pathname.slice(1))}`;
    if (host === 'vimeo.com' && /^\/\d+$/.test(u.pathname)) return `https://player.vimeo.com/video${u.pathname}`;
  } catch { /* not a URL */ }
  return '';
}
