import type { Lang } from "@/lib/i18n/dictionary";
import type { PrivacyContent } from "@/lib/privacyContent";

// Plain-language terms for a small personal project. Keep in step with
// privacyContent.ts; update the date when the text changes.

export const termsContent: Record<Lang, PrivacyContent> = {
  en: {
    title: "Terms of use",
    updated: "Last updated: 20 December 2026",
    intro:
      "Student Keep is a free, invite-only study tracker run by an individual student, not a company. By creating an account or using the site you agree to these terms. They are short on purpose.",
    sections: [
      {
        heading: "Using the site",
        bullets: [
          "Use it to keep track of your own studies: semesters, courses, lectures, homework and grades.",
          "One account per person. Keep your password to yourself; you are responsible for what happens in your account.",
          "Do not try to break, overload or get around the site's security, and do not access other people's data.",
          "Only upload files you are allowed to share, and nothing illegal or harmful.",
        ],
      },
      {
        heading: "Your content",
        paragraphs: [
          "What you add stays yours. You allow the site to store and process it only so it can work for you, as described in the privacy note. You can delete your account at any time in Settings, which deletes your data and files.",
        ],
      },
      {
        heading: "Google Calendar and Tasks (optional)",
        paragraphs: [
          "Connecting Google is optional. If you connect it, the site writes events and tasks to your Google account as described in the privacy note, and your use of Google is also covered by Google's own terms. You can disconnect at any time in Settings.",
        ],
      },
      {
        heading: "No guarantees",
        paragraphs: [
          "The site is provided as is, for free. It may have bugs, be unavailable at times, change, or shut down. Keep your own copies of anything important, such as uploaded files and grades. To the extent the law allows, the person who runs the site is not liable for any loss that comes from using it.",
        ],
      },
      {
        heading: "Ending access",
        paragraphs: [
          "Accounts that break these terms may be suspended or deleted. You can stop using the site and delete your account whenever you like.",
        ],
      },
      {
        heading: "Changes and contact",
        paragraphs: [
          "If these terms change, the date at the top will be updated. Questions go to the person who gave you your invite code.",
        ],
      },
    ],
  },
  he: {
    title: "תנאי שימוש",
    updated: "עודכן לאחרונה: 20 בדצמבר 2026",
    intro:
      "Student Keep הוא כלי חינמי למעקב אחרי לימודים, בהזמנה בלבד, שמופעל על ידי סטודנט יחיד ולא על ידי חברה. יצירת חשבון או שימוש באתר מהווים הסכמה לתנאים האלה. הם קצרים בכוונה.",
    sections: [
      {
        heading: "שימוש באתר",
        bullets: [
          "השתמשו באתר כדי לעקוב אחרי הלימודים שלכם: סמסטרים, קורסים, הרצאות, מטלות וציונים.",
          "חשבון אחד לכל אדם. שמרו את הסיסמה לעצמכם; אתם אחראים למה שקורה בחשבון שלכם.",
          "אל תנסו לפרוץ, להעמיס או לעקוף את האבטחה של האתר, ואל תיגשו למידע של אחרים.",
          "העלו רק קבצים שמותר לכם לשתף, ושום דבר לא חוקי או מזיק.",
        ],
      },
      {
        heading: "התוכן שלכם",
        paragraphs: [
          "מה שאתם מוסיפים נשאר שלכם. אתם מתירים לאתר לשמור ולעבד אותו רק כדי שיוכל לעבוד בשבילכם, כפי שמתואר בהודעת הפרטיות. אפשר למחוק את החשבון בכל עת בהגדרות, וזה מוחק את המידע והקבצים שלכם.",
        ],
      },
      {
        heading: "יומן Google ו-Google Tasks (אופציונלי)",
        paragraphs: [
          "החיבור ל-Google אינו חובה. אם תחברו אותו, האתר יכתוב אירועים ומשימות לחשבון ה-Google שלכם כפי שמתואר בהודעת הפרטיות, והשימוש שלכם ב-Google כפוף גם לתנאים של Google. אפשר להתנתק בכל עת בהגדרות.",
        ],
      },
      {
        heading: "ללא אחריות",
        paragraphs: [
          "האתר ניתן כמו שהוא, בחינם. ייתכנו בו באגים, הוא עלול להיות לא זמין לפעמים, להשתנות או להיסגר. שמרו עותקים משלכם של כל דבר חשוב, כמו קבצים שהעליתם וציונים. ככל שהחוק מאפשר, מי שמפעיל את האתר אינו אחראי לנזק שנובע מהשימוש בו.",
        ],
      },
      {
        heading: "הפסקת גישה",
        paragraphs: [
          "חשבונות שמפרים את התנאים האלה עלולים להיות מושעים או נמחקים. אתם יכולים להפסיק להשתמש באתר ולמחוק את החשבון מתי שתרצו.",
        ],
      },
      {
        heading: "שינויים ויצירת קשר",
        paragraphs: [
          "אם התנאים ישתנו, התאריך בראש הדף יתעדכן. שאלות אפשר להפנות למי שנתן לכם את קוד ההזמנה.",
        ],
      },
    ],
  },
};
