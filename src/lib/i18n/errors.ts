import type { Lang } from "./dictionary";

// Server actions answer in English; the form that shows the message translates
// it here. hebrew.test.tsx fails when a new message has no entry.
const EXACT: Record<string, string> = {
  "Saved.": "נשמר.",
  "Enter a valid email address.": "הזינו כתובת אימייל תקינה.",
  "Please try again later.": "נסו שוב מאוחר יותר.",
  "An account with that email already exists.": "כבר קיים חשבון עם כתובת האימייל הזו.",
  "That code is not valid for this email, or it has expired.": "הקוד אינו תקף לכתובת הזו, או שפג תוקפו.",
  "Incorrect email or password.": "אימייל או סיסמה שגויים.",
  "Too many attempts. Please try again in a few minutes.": "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות.",
  "Course name is required.": "חובה להזין שם קורס.",
  "Assignment name is required.": "חובה להזין שם מטלה.",
  "Name, start date and end date are required.": "חובה להזין שם, תאריך התחלה ותאריך סיום.",
  "All fields are required.": "חובה למלא את כל השדות.",
  "Invalid input.": "הקלט אינו תקין.",
  "Invalid date.": "התאריך אינו תקין.",
  "Invalid due date.": "תאריך ההגשה אינו תקין.",
  "Invalid color.": "הצבע אינו תקין.",
  "Invalid day of week.": "היום בשבוע אינו תקין.",
  "Upload failed.": "ההעלאה נכשלה.",
  "Please choose a PDF file.": "בחרו קובץ PDF.",
  "Please upload a valid PDF file.": "העלו קובץ PDF תקין.",
  "PDF files must be 10MB or smaller.": "קובץ PDF יכול להיות עד 10MB.",
  "The file is empty.": "הקובץ ריק.",
  "Due date is not valid.": "תאריך ההגשה אינו תקין.",
  "Exam date is not valid.": "תאריך הבחינה אינו תקין.",
  "Grade must be a number between 0 and 100.": "הציון חייב להיות מספר בין 0 ל-100.",
  "Lectures can meet every week or every two weeks.": "הרצאות יכולות להתקיים כל שבוע או כל שבועיים.",
  "End date must be after start date.": "תאריך הסיום חייב להיות אחרי תאריך ההתחלה.",
  "End time must be after start time.": "שעת הסיום חייבת להיות אחרי שעת ההתחלה.",
  "Start time must look like 09:30.": "שעת ההתחלה צריכה להיראות כך: 09:30.",
  "End time must look like 11:15.": "שעת הסיום צריכה להיראות כך: 11:15.",
  "Enter a start time, or clear the end time too.": "הזינו שעת התחלה, או מחקו גם את שעת הסיום.",
  "This lecture has no date.": "להרצאה הזו אין תאריך.",
  "Not found.": "לא נמצא.",
  "Choose the make-up date.": "בחרו תאריך השלמה.",
  "There is no cancelled class to reschedule.": "אין שיעור מבוטל לקביעה מחדש.",
  "Pick a date before the course's last lecture.": "בחרו תאריך שלפני ההרצאה האחרונה בקורס.",
  "Connect Google first.": "חברו קודם את Google.",
  "Request sent. If it is approved, you will receive a code from the site owner.": "הבקשה נשלחה. אם תאושר, תקבלו קוד מבעל האתר.",
  "Request not found.": "הבקשה לא נמצאה.",
};

const FIELDS: Record<string, string> = {
  Name: "השם",
  "Course name": "שם הקורס",
  "Course number": "מספר הקורס",
  "Assignment name": "שם המטלה",
  Details: "הפרטים",
  Answer: "התשובה",
  Title: "הכותרת",
  "Degree name": "שם התואר",
  "Start date": "תאריך ההתחלה",
  "End date": "תאריך הסיום",
  "Exam date": "תאריך הבחינה",
  "Due date": "תאריך ההגשה",
  Date: "התאריך",
  Credits: "נקודות הזכות",
  "Credits required": "נקודות הזכות הנדרשות",
};
const field = (name: string) => FIELDS[name] ?? name;

// Order matters: specific sentences before the generic "<field> ..." ones.
const PATTERNS: [RegExp, (...m: string[]) => string][] = [
  [/Password must be at least (\d+) characters\./g, (n) => `הסיסמה חייבת להכיל לפחות ${n} תווים.`],
  [/Password must be at most (\d+) bytes\./g, () => "הסיסמה ארוכה מדי."],
  [/Total lectures must be between 0 and (\d+)\./g, (n) => `מספר ההרצאות חייב להיות בין 0 ל-${n}.`],
  [/^(.+) must be (\d+) characters or fewer\.$/g, (f, n) => `${field(f)}: עד ${n} תווים.`],
  [/^(.+) is not a valid date\.$/g, (f) => `${field(f)} אינו תאריך תקין.`],
  [/^(.+) must be between 2000 and 2100\.$/g, (f) => `${field(f)} חייב להיות בין 2000 ל-2100.`],
  [/^You can have at most (\d+) semesters\.$/g, (n) => `אפשר עד ${n} סמסטרים.`],
  [/^You can have at most (\d+) courses\.$/g, (n) => `אפשר עד ${n} קורסים.`],
  [/^(.+) must be a number between 0 and (\d+)\.$/g, (f, n) => `${field(f)}: מספר בין 0 ל-${n}.`],
  // Google sync summary and errors
  [/Lectures: /g, () => "הרצאות: "],
  [/Assignments: /g, () => "מטלות: "],
  [/Exam dates: /g, () => "תאריכי בחינות: "],
  [/(\d+) added/g, (n) => `${n} נוספו`],
  [/(\d+) updated/g, (n) => `${n} עודכנו`],
  [/(\d+) removed/g, (n) => `${n} הוסרו`],
  [/(\d+) already up to date/g, (n) => `${n} כבר מעודכנים`],
  [/(\d+) failed/g, (n) => `${n} נכשלו`],
  [/nothing to sync \(items need a date to sync\)/g, () => "אין מה לסנכרן (נדרש תאריך)"],
  [/Google rejected the saved connection[^]*$/g, () => "Google דחה את החיבור השמור. נתקו וחברו מחדש."],
  [/The saved Google connection can't be read[^]*$/g, () => "אי אפשר לקרוא את החיבור השמור ל-Google. נתקו וחברו מחדש."],
  [/Google is rate-limiting requests[^]*$/g, () => "Google מגביל את קצב הבקשות. המתינו דקה ולחצו שוב על שמירה."],
  [/The Google Calendar API or Google Tasks API[^]*$/g, () => "ה-API של Google Calendar או Google Tasks אינו מופעל בפרויקט."],
  [/Google didn't grant calendar\/tasks access[^]*$/g, () => "Google לא נתן גישה ליומן ולמשימות. נתקו, חברו מחדש וסמנו את כל ההרשאות."],
  [/Google rejected the sign-in[^]*$/g, () => "Google דחה את ההתחברות. נתקו וחברו מחדש."],
  [/Google refused the request \(403\)[^]*$/g, () => "Google דחה את הבקשה (403). בדקו את רשימת משתמשי הבדיקה ושה-API מופעלים."],
  [/Google sync failed: /g, () => "סנכרון Google נכשל: "],
];

export function translateMessage(message: string, lang: Lang): string {
  if (lang !== "he") return message;
  return EXACT[message] ?? PATTERNS.reduce((out, [re, to]) => out.replace(re, (...a) => to(...a.slice(1))), message);
}
