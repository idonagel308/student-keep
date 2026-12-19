// Renders the server pages with a fake database to check their structure.
import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import CoursePage from "./courses/[id]/page";
import SemesterPage from "./semesters/[id]/page";
import DegreePage from "./degree/page";

const db = vi.hoisted(() => {
  const day = (n: number) => new Date(Date.now() + n * 864e5);
  const course = {
    id: "c1",
    semesterId: "s1",
    name: "Algebra",
    courseNumber: null,
    color: null,
    credits: null,
    totalLectures: 1,
    examScore: null,
    examDate: null,
    passGrade: false,
    dayOfWeek: null,
    lectureStartTime: null,
    lectureEndTime: null,
    lectureIntervalWeeks: 1,
    missedLectures: 0,
    createdAt: day(-10),
    lectures: [
      { id: "l1", courseId: "c1", number: 1, title: null, watched: false, scheduledDate: day(-3), startTime: null, endTime: null, summaryFileUrl: null, summaryFileName: null },
    ],
    homework: [],
  };
  const semester = { id: "s1", name: "Winter", startDate: day(-30), endDate: day(30), courses: [course] };
  return { course: { ...course, semester }, semester, list: [] as unknown[] };
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    course: { findFirst: async () => db.course },
    semester: { findFirst: async () => db.semester, findMany: async () => db.list },
  },
}));
vi.mock("@/lib/dal", () => ({ requireUser: async () => ({ id: "u1" }) }));
vi.mock("@/lib/i18n/getLang", () => ({ getLang: async () => "en" }));
const stubs = vi.hoisted(() => (...names: string[]) => Object.fromEntries(names.map((n) => [n, () => {}])));
vi.mock("@/app/actions/lectures", () =>
  stubs("toggleLecture", "uploadLectureSummary", "removeLectureSummary", "updateLecture", "cancelLecture", "scheduleLecturesWeekly", "rescheduleMissedLecture", "dismissMissedLecture")
);
vi.mock("@/app/actions/homework", () => stubs("createHomework", "updateHomework", "toggleHomework", "deleteHomework", "removeHomeworkFile"));
vi.mock("@/app/actions/courses", () => stubs("createCourse", "updateCourse", "deleteCourse", "setCourseGrade"));
vi.mock("@/app/actions/semesters", () => stubs("createSemester", "updateSemester", "deleteSemester"));

const params = (id: string) => Promise.resolve({ id });
const course = async () => renderToStaticMarkup(await CoursePage({ params: params("c1") }));
const semester = async () => renderToStaticMarkup(await SemesterPage({ params: params("s1") }));

describe("page headers", () => {
  it("keeps Delete out of the course header (it lives in the edit dialog)", async () => {
    expect((await course()).split("<section")[0]).not.toContain(">Delete<");
  });

  it("keeps Delete out of the semester header", async () => {
    expect((await semester()).split("card elev-sm")[0]).not.toContain(">Delete<");
  });
});

describe("destructive buttons", () => {
  it("are not parked next to Edit on a course card", async () => {
    expect(await semester()).not.toMatch(/aria-label="Delete /);
  });

  it("are not parked next to Edit on a homework item", async () => {
    db.course.homework = [{ id: "h1", courseId: "c1", name: "Set 1", details: null, dueDate: null, completed: false, answerText: null, assignmentFileUrl: null, assignmentFileName: null, answerFileUrl: null, answerFileName: null }] as never;
    expect(await course()).not.toMatch(/aria-label="Delete /);
    db.course.homework = [];
  });
});

describe("long names", () => {
  it("are held to three lines on a course card, with the full name on hover", async () => {
    expect(await semester()).toMatch(/class="clamp-3" dir="auto" title="Algebra"/);
  });
});

describe("layout", () => {
  it("puts homework before the long lecture list on the course page", async () => {
    const html = await course();
    expect(html.indexOf("No homework")).toBeLessThan(html.indexOf("Lecture 1"));
  });

  it("names the semester before showing its pace", async () => {
    const html = await semester();
    expect(html.indexOf("<h1")).toBeLessThan(html.indexOf(">Pace<"));
  });
});

describe("text typed in the other direction", () => {
  it("isolates the course number and lets answers pick their own direction", async () => {
    const original = { courseNumber: db.course.courseNumber, homework: db.course.homework };
    Object.assign(db.course, {
      courseNumber: "20585-A",
      homework: [{ id: "h1", courseId: "c1", name: "HW", details: "Prove it.", answerText: "Done.", completed: false, dueDate: null, createdAt: new Date(), assignmentFileUrl: null, assignmentFileName: null, answerFileUrl: null, answerFileName: null }],
    });
    const html = await course();
    Object.assign(db.course, original);
    expect(html).toContain("<bdi>20585-A</bdi>");
    expect(html).toMatch(/dir="auto"[^>]*>Prove it\./);
    expect(html).toMatch(/dir="auto"[^>]*>Done\./);
  });
});

describe("degree page", () => {
  const degree = async () => renderToStaticMarkup(await DegreePage());

  it("says so when there are no semesters", async () => {
    expect(await degree()).toContain("No semesters yet.");
  });

  it("shows semester names as text, not as blue actions", async () => {
    db.list.push(db.semester);
    const html = await degree();
    db.list.length = 0;
    expect(html).toMatch(/class="row-link"[^>]*href="\/semesters\/s1"|href="\/semesters\/s1"[^>]*class="row-link"/);
  });
});
