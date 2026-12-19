import { createContext, useContext, type ReactNode } from "react";

export type Lang = "de" | "en";
export const LANGS: Lang[] = ["de", "en"];

const en = {
  appName: "Hot Takes",
  tagline: "The party survey for controversial opinions",
  "nav.home": "Home",
  "nav.gdpr": "GDPR",
  "pref.language": "Language",
  "pref.theme": "Theme",
  "pref.theme.system": "Auto",
  "pref.theme.light": "Light",
  "pref.theme.dark": "Dark",

  "home.intro":
    "Write down the hot takes and questions you always wanted to ask in public. Share the QR code at your party, watch the answers roll in on a live dashboard.",
  "home.create": "Throw a party",
  "home.title": "Party name",
  "home.titlePlaceholder": "Julia's 30th",
  "home.createButton": "Create survey",
  "home.myParties": "Your parties",
  "home.myPartiesHint":
    "Stored in this browser only. Keep your admin link safe!",
  "home.noParties": "No parties yet.",
  "home.openAdmin": "Manage",

  "admin.title": "Party admin",
  "admin.notFound": "Party not found or wrong admin key.",
  "admin.secretWarning":
    "This page is your admin page. Bookmark it, never share this link.",
  "admin.settings": "Settings",
  "admin.partyTitle": "Title",
  "admin.description": "Welcome text for guests",
  "admin.allowMultiple": "Guests may answer multiple times",
  "admin.allowMultipleHint":
    "If off, each guest (browser) can submit only once.",
  "admin.trinity": "Holy-trinity vibe check",
  "admin.trinityHint":
    "Each guest is scored as atzig, fotzig or mausig from their answers. Set the points per answer when editing a question.",
  "admin.isOpen": "Accepting answers",
  "admin.save": "Save",
  "admin.saved": "Saved",
  "admin.share": "Invite guests",
  "admin.shareHint": "Print or show this QR code. Guests scan it to answer.",
  "admin.guestLink": "Guest link",
  "admin.dashboardLink": "Public dashboard",
  "admin.copy": "Copy",
  "admin.copied": "Copied!",
  "admin.downloadQr": "Download QR code",
  "admin.questions": "Questions",
  "admin.noQuestions": "No questions yet — add your first hot take below.",
  "admin.addQuestion": "Add question",
  "admin.editQuestion": "Edit question",
  "admin.type": "Answer type",
  "admin.type.slider": "Slider",
  "admin.type.grid": "2D scale",
  "admin.type.radio": "Single choice",
  "admin.type.checkbox": "Multiple choice",
  "admin.type.text": "Free text",
  "admin.prompt": "Question or hot take",
  "admin.promptPlaceholder": "Pineapple belongs on pizza.",
  "admin.leftLabel": "Left label",
  "admin.midLabel": "Middle label",
  "admin.rightLabel": "Right label",
  "admin.leftDefault": "Totally disagree",
  "admin.midDefault": "Meh",
  "admin.rightDefault": "Totally agree",
  "admin.gridHint":
    "Guests drag a point inside a square. Name both ends of each axis.",
  "admin.xLeftLabel": "Left end (x axis)",
  "admin.xRightLabel": "Right end (x axis)",
  "admin.yBottomLabel": "Bottom end (y axis)",
  "admin.yTopLabel": "Top end (y axis)",
  "admin.xLeftLabelExample": "Politically left",
  "admin.xRightLabelExample": "Politically right",
  "admin.yBottomLabelExample": "Poor",
  "admin.yTopLabelExample": "Rich",
  "admin.options": "Options",
  "admin.option": "Option {n}",
  "admin.addOption": "Add option",
  "admin.removeOption": "Remove option",
  "admin.placeholder": "Placeholder text",
  "admin.vibePoints": "Vibe points",
  "admin.vibePointsHint":
    "How many points (0–5) this answer adds to each vibe. The highest total wins.",
  "admin.vibeSliderHint":
    "Points at each end of the slider; answers in between get a blend of both.",
  "admin.vibeTextHint":
    "Free-text answers can’t be scored and don’t count towards the vibe.",
  "admin.vibeLeftEnd": "Left end ({label})",
  "admin.vibeRightEnd": "Right end ({label})",
  "admin.vibeBottomEnd": "Bottom end ({label})",
  "admin.vibeTopEnd": "Top end ({label})",
  "admin.vibeGridHint":
    "Points at each end of both axes. Each axis blends its two ends like a slider, and both axes add up.",
  "admin.vibeCounts": "Counts towards vibe",
  "admin.vibeNoWeights":
    "The vibe check is on, but no question awards vibe points yet. Edit a slider or choice question to set them.",
  "admin.cancel": "Cancel",
  "whiteboard.open": "Import from whiteboard photo",
  "whiteboard.title": "Import from whiteboard",
  "whiteboard.hint":
    "Take a photo of your whiteboard. An AI model reads the questions off it, and you check them before anything is added.",
  "whiteboard.pick": "Choose or take a photo",
  "whiteboard.reading": "Reading the whiteboard…",
  "whiteboard.found":
    "Found {n} questions. Check, edit or remove them, then add them to the survey.",
  "whiteboard.none":
    "No questions found on this photo. Try a sharper, straight-on shot.",
  "whiteboard.addAll": "Add {n} questions",
  "whiteboard.another": "Use another photo",
  "whiteboard.noApiKey":
    "The whiteboard import is not set up: the server has no ANTHROPIC_API_KEY (or set LOCAL_AI_URL to use a local model).",
  "whiteboard.localUnavailable":
    "The local AI model could not be reached. Is it running, and is the model (LOCAL_AI_MODEL) installed?",
  "whiteboard.busy": "Too many requests right now. Try again in a minute.",
  "whiteboard.failed":
    "Could not read the whiteboard. Try again or use another photo.",
  "whiteboard.badImage": "This file could not be read as an image.",
  "admin.delete": "Delete",
  "admin.edit": "Edit",
  "admin.moveUp": "Move up",
  "admin.moveDown": "Move down",
  "admin.responses": "Responses so far: {n}",
  "admin.resetResponses": "Delete all responses",
  "admin.confirmReset": "Really delete all responses? This cannot be undone.",
  "admin.confirmDelete": "Delete this question and its answers?",
  "admin.minOptions": "Add at least two options.",
  "admin.promptRequired": "Please enter a question.",

  "guest.closed": "This survey is closed. Check out the results instead!",
  "guest.alreadyAnswered": "You already answered this survey.",
  "guest.seeMine": "See my answers",
  "guest.name": "Your name (optional)",
  "guest.namePlaceholder": "Anonymous party animal",
  "guest.submit": "Send my takes",
  "guest.submitting": "Sending…",
  "guest.vibeTitle": "Holy trinity vibe check",
  "guest.vibeIntro":
    "Your answers reveal whether you are atzig, fotzig or mausig. Find out after sending.",
  "guest.empty": "The host has not added any questions yet.",
  "guest.answerSomething": "Answer at least one question.",
  "guest.question": "Question {n} of {total}",
  "guest.optional": "Skip whatever you like.",
  "guest.gridHint":
    "Tap or drag inside the square to answer — untouched counts as skipped.",
  "guest.sliderHint":
    "Drag the slider to answer — untouched counts as skipped.",

  "results.title": "Live results",
  "results.responses": "Responses: {n}",
  "results.answers": "Answers: {n}",
  "results.average": "Average",
  "results.noAnswers": "No answers yet.",
  "results.vibes": "Vibe distribution",
  "results.answerToo": "Answer the survey",
  "results.live": "Updates live",
  "results.tvMode": "TV mode",
  "admin.tvLink": "TV dashboard (fullscreen, runs by itself)",
  "tv.responses": "responses",
  "tv.joinShort": "Join in!",
  "tv.join": "Scan & join in!",
  "tv.joinSub": "Open your camera, scan the code and drop your hot takes.",
  "tv.question": "Question {n} of {total}",
  "tv.more": "+ {n} more",
  "tv.trinity": "Holy trinity",
  "tv.partyVibe": "This party is {vibe}",
  "tv.newResponse": "🔥 New hot take!",
  "tv.newResponses": "🔥 {n} new hot takes!",
  "tv.fullscreenHint": "Click or press F for fullscreen",
  "tv.xmasToggle": "Switch Christmas mode",
  "tv.xmasOn": "Christmas",
  "tv.xmasOff": "Normal",
  "tv.newResponseXmas": "🎅 Ho ho ho! New hot take!",
  "tv.newResponsesXmas": "🎁 {n} new hot takes!",

  "mine.title": "{name}'s hot takes",
  "mine.anonymous": "Anonymous",
  "mine.thanks": "Thanks! Your answers are in.",
  "mine.share": "Share my results",
  "mine.shareText": "My hot takes at {party}",
  "mine.you": "You",
  "mine.crowd": "Crowd",
  "mine.agree": "{pct}% picked the same",
  "mine.skipped": "Skipped",
  "mine.yourVibe": "Your vibe",
  "mine.toDashboard": "See everyone’s results",
  "mine.vibeFrom": "Vibe points from this answer",
  "mine.again": "Answer again",

  "vibe.atzig": "atzig",
  "vibe.fotzig": "fotzig",
  "vibe.mausig": "mausig",
  "vibe.atzig.desc": "Loud, honest, baggy. Rather embarrassing than boring.",
  "vibe.fotzig.desc":
    "Glitter, confidence, too much in the best way. Late but stunning.",
  "vibe.mausig.desc":
    "Soft, punctual, has snacks and plasters. Greets every dog.",

  "error.generic": "Something went wrong.",
  "error.notFound": "Nothing here.",
};

export type MessageKey = keyof typeof en;

const de: Record<MessageKey, string> = {
  appName: "Hot Takes",
  tagline: "Die Party-Umfrage für kontroverse Meinungen",
  "nav.home": "Start",
  "nav.gdpr": "DSGVO",
  "pref.language": "Sprache",
  "pref.theme": "Design",
  "pref.theme.system": "Auto",
  "pref.theme.light": "Hell",
  "pref.theme.dark": "Dunkel",

  "home.intro":
    "Schreib die Hot Takes und Fragen auf, die du schon immer mal öffentlich stellen wolltest. Teil den QR-Code auf deiner Party und sieh live zu, wie die Antworten reinkommen.",
  "home.create": "Party starten",
  "home.title": "Name der Party",
  "home.titlePlaceholder": "Julias 30.",
  "home.createButton": "Umfrage erstellen",
  "home.myParties": "Deine Partys",
  "home.myPartiesHint":
    "Nur in diesem Browser gespeichert. Pass gut auf deinen Admin-Link auf!",
  "home.noParties": "Noch keine Partys.",
  "home.openAdmin": "Verwalten",

  "admin.title": "Party-Admin",
  "admin.notFound": "Party nicht gefunden oder falscher Admin-Schlüssel.",
  "admin.secretWarning":
    "Das ist deine Admin-Seite. Setz ein Lesezeichen und teil diesen Link mit niemandem.",
  "admin.settings": "Einstellungen",
  "admin.partyTitle": "Titel",
  "admin.description": "Begrüßungstext für Gäste",
  "admin.allowMultiple": "Gäste dürfen mehrfach antworten",
  "admin.allowMultipleHint":
    "Wenn aus, kann jeder Gast (Browser) nur einmal abschicken.",
  "admin.trinity": "Holy-Trinity-Vibe-Check",
  "admin.trinityHint":
    "Jeder Gast wird anhand seiner Antworten als atzig, fotzig oder mausig eingestuft. Die Punkte pro Antwort legst du beim Bearbeiten einer Frage fest.",
  "admin.isOpen": "Antworten erlaubt",
  "admin.save": "Speichern",
  "admin.saved": "Gespeichert",
  "admin.share": "Gäste einladen",
  "admin.shareHint":
    "Druck den QR-Code aus oder zeig ihn her. Gäste scannen ihn und antworten.",
  "admin.guestLink": "Gäste-Link",
  "admin.dashboardLink": "Öffentliches Dashboard",
  "admin.copy": "Kopieren",
  "admin.copied": "Kopiert!",
  "admin.downloadQr": "QR-Code herunterladen",
  "admin.questions": "Fragen",
  "admin.noQuestions":
    "Noch keine Fragen – füg unten deinen ersten Hot Take hinzu.",
  "admin.addQuestion": "Frage hinzufügen",
  "admin.editQuestion": "Frage bearbeiten",
  "admin.type": "Antworttyp",
  "admin.type.slider": "Schieberegler",
  "admin.type.grid": "2D-Skala",
  "admin.type.radio": "Einfachauswahl",
  "admin.type.checkbox": "Mehrfachauswahl",
  "admin.type.text": "Freitext",
  "admin.prompt": "Frage oder Hot Take",
  "admin.promptPlaceholder": "Ananas gehört auf Pizza.",
  "admin.leftLabel": "Beschriftung links",
  "admin.midLabel": "Beschriftung Mitte",
  "admin.rightLabel": "Beschriftung rechts",
  "admin.leftDefault": "Stimme gar nicht zu",
  "admin.midDefault": "Egal",
  "admin.rightDefault": "Stimme voll zu",
  "admin.gridHint":
    "Gäste ziehen einen Punkt in einem Quadrat. Benenne beide Enden jeder Achse.",
  "admin.xLeftLabel": "Linkes Ende (x-Achse)",
  "admin.xRightLabel": "Rechtes Ende (x-Achse)",
  "admin.yBottomLabel": "Unteres Ende (y-Achse)",
  "admin.yTopLabel": "Oberes Ende (y-Achse)",
  "admin.xLeftLabelExample": "Politisch links",
  "admin.xRightLabelExample": "Politisch rechts",
  "admin.yBottomLabelExample": "Arm",
  "admin.yTopLabelExample": "Reich",
  "admin.options": "Optionen",
  "admin.option": "Option {n}",
  "admin.addOption": "Option hinzufügen",
  "admin.removeOption": "Option entfernen",
  "admin.placeholder": "Platzhaltertext",
  "admin.vibePoints": "Vibe-Punkte",
  "admin.vibePointsHint":
    "Wie viele Punkte (0–5) diese Antwort jedem Vibe gibt. Die höchste Summe gewinnt.",
  "admin.vibeSliderHint":
    "Punkte an beiden Enden des Reglers; Antworten dazwischen bekommen eine Mischung aus beiden.",
  "admin.vibeTextHint":
    "Freitext-Antworten lassen sich nicht bewerten und zählen nicht zum Vibe.",
  "admin.vibeLeftEnd": "Linkes Ende ({label})",
  "admin.vibeRightEnd": "Rechtes Ende ({label})",
  "admin.vibeBottomEnd": "Unteres Ende ({label})",
  "admin.vibeTopEnd": "Oberes Ende ({label})",
  "admin.vibeGridHint":
    "Punkte an jedem Ende beider Achsen. Jede Achse mischt ihre beiden Enden wie ein Regler, beide Achsen werden addiert.",
  "admin.vibeCounts": "Zählt zum Vibe",
  "admin.vibeNoWeights":
    "Der Vibe-Check ist an, aber noch keine Frage vergibt Vibe-Punkte. Bearbeite eine Regler- oder Auswahlfrage, um sie festzulegen.",
  "admin.cancel": "Abbrechen",
  "whiteboard.open": "Vom Whiteboard-Foto importieren",
  "whiteboard.title": "Vom Whiteboard importieren",
  "whiteboard.hint":
    "Mach ein Foto von deinem Whiteboard. Ein KI-Modell liest die Fragen ab, und du prüfst sie, bevor etwas hinzugefügt wird.",
  "whiteboard.pick": "Foto auswählen oder aufnehmen",
  "whiteboard.reading": "Whiteboard wird gelesen…",
  "whiteboard.found":
    "{n} Fragen gefunden. Prüfe, bearbeite oder entferne sie und füg sie dann zur Umfrage hinzu.",
  "whiteboard.none":
    "Auf diesem Foto wurden keine Fragen gefunden. Versuch ein schärferes Foto von vorne.",
  "whiteboard.addAll": "{n} Fragen hinzufügen",
  "whiteboard.another": "Anderes Foto verwenden",
  "whiteboard.noApiKey":
    "Der Whiteboard-Import ist nicht eingerichtet: Auf dem Server fehlt ANTHROPIC_API_KEY (oder setze LOCAL_AI_URL für ein lokales Modell).",
  "whiteboard.localUnavailable":
    "Das lokale KI-Modell ist nicht erreichbar. Läuft es, und ist das Modell (LOCAL_AI_MODEL) installiert?",
  "whiteboard.busy":
    "Gerade zu viele Anfragen. Versuch es in einer Minute nochmal.",
  "whiteboard.failed":
    "Das Whiteboard konnte nicht gelesen werden. Versuch es nochmal oder nimm ein anderes Foto.",
  "whiteboard.badImage": "Diese Datei konnte nicht als Bild gelesen werden.",
  "admin.delete": "Löschen",
  "admin.edit": "Bearbeiten",
  "admin.moveUp": "Nach oben",
  "admin.moveDown": "Nach unten",
  "admin.responses": "Bisherige Teilnahmen: {n}",
  "admin.resetResponses": "Alle Antworten löschen",
  "admin.confirmReset":
    "Wirklich alle Antworten löschen? Das kann nicht rückgängig gemacht werden.",
  "admin.confirmDelete": "Diese Frage samt Antworten löschen?",
  "admin.minOptions": "Füg mindestens zwei Optionen hinzu.",
  "admin.promptRequired": "Bitte gib eine Frage ein.",

  "guest.closed":
    "Diese Umfrage ist geschlossen. Schau dir stattdessen die Ergebnisse an!",
  "guest.alreadyAnswered": "Du hast diese Umfrage schon beantwortet.",
  "guest.seeMine": "Meine Antworten ansehen",
  "guest.name": "Dein Name (optional)",
  "guest.namePlaceholder": "Anonymes Partytier",
  "guest.submit": "Meine Takes abschicken",
  "guest.submitting": "Wird gesendet…",
  "guest.vibeTitle": "Holy-Trinity-Vibe-Check",
  "guest.vibeIntro":
    "Deine Antworten verraten, ob du atzig, fotzig oder mausig bist. Du erfährst es nach dem Abschicken.",
  "guest.empty": "Der Host hat noch keine Fragen hinzugefügt.",
  "guest.answerSomething": "Beantworte mindestens eine Frage.",
  "guest.question": "Frage {n} von {total}",
  "guest.optional": "Überspring, was du willst.",
  "guest.gridHint":
    "Tippe oder zieh im Quadrat, um zu antworten – unberührt zählt als übersprungen.",
  "guest.sliderHint":
    "Zieh den Regler, um zu antworten – unberührt zählt als übersprungen.",

  "results.title": "Live-Ergebnisse",
  "results.responses": "Teilnahmen: {n}",
  "results.answers": "Antworten: {n}",
  "results.average": "Durchschnitt",
  "results.noAnswers": "Noch keine Antworten.",
  "results.vibes": "Vibe-Verteilung",
  "results.answerToo": "Umfrage beantworten",
  "results.live": "Aktualisiert live",
  "results.tvMode": "TV-Modus",
  "admin.tvLink": "TV-Dashboard (Vollbild, läuft von selbst)",
  "tv.responses": "Teilnahmen",
  "tv.joinShort": "Mitmachen!",
  "tv.join": "Scannen & mitmachen!",
  "tv.joinSub": "Kamera auf, Code scannen und deine Hot Takes abgeben.",
  "tv.question": "Frage {n} von {total}",
  "tv.more": "+ {n} weitere",
  "tv.trinity": "Heilige Dreifaltigkeit",
  "tv.partyVibe": "Diese Party ist {vibe}",
  "tv.newResponse": "🔥 Neuer Hot Take!",
  "tv.newResponses": "🔥 {n} neue Hot Takes!",
  "tv.fullscreenHint": "Klicken oder F drücken für Vollbild",
  "tv.xmasToggle": "Weihnachtsmodus umschalten",
  "tv.xmasOn": "Weihnachten",
  "tv.xmasOff": "Normal",
  "tv.newResponseXmas": "🎅 Ho ho ho! Neuer Hot Take!",
  "tv.newResponsesXmas": "🎁 {n} neue Hot Takes!",

  "mine.title": "Hot Takes von {name}",
  "mine.anonymous": "Anonym",
  "mine.thanks": "Danke! Deine Antworten sind angekommen.",
  "mine.share": "Meine Ergebnisse teilen",
  "mine.shareText": "Meine Hot Takes bei {party}",
  "mine.you": "Du",
  "mine.crowd": "Alle",
  "mine.agree": "{pct}% haben dasselbe gewählt",
  "mine.skipped": "Übersprungen",
  "mine.yourVibe": "Dein Vibe",
  "mine.toDashboard": "Ergebnisse aller ansehen",
  "mine.vibeFrom": "Vibe-Punkte aus dieser Antwort",
  "mine.again": "Nochmal antworten",

  "vibe.atzig": "atzig",
  "vibe.fotzig": "fotzig",
  "vibe.mausig": "mausig",
  "vibe.atzig.desc": "Laut, ehrlich, baggy. Lieber peinlich als langweilig.",
  "vibe.fotzig.desc":
    "Glitzer, Selbstbewusstsein, im besten Sinne zu viel. Spät, aber umwerfend.",
  "vibe.mausig.desc":
    "Weich, pünktlich, hat Snacks und Pflaster dabei. Begrüßt jeden Hund.",

  "error.generic": "Da ist etwas schiefgelaufen.",
  "error.notFound": "Hier ist nichts.",
};

const dictionaries: Record<Lang, Record<MessageKey, string>> = { en, de };

export type Translate = (
  key: MessageKey,
  vars?: Record<string, string | number>,
) => string;

export function translator(lang: Lang): Translate {
  const dict = dictionaries[lang];
  return (key, vars) => {
    let s = dict[key] ?? en[key] ?? key;
    if (vars)
      for (const [k, v] of Object.entries(vars))
        s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

export function parseLang(v: string | undefined | null): Lang | null {
  if (!v) return null;
  const short = v.toLowerCase().slice(0, 2);
  return short === "de" || short === "en" ? short : null;
}

/** Pick a language from an Accept-Language header. */
export function langFromAcceptLanguage(header: string | undefined): Lang {
  for (const part of (header ?? "").split(",")) {
    const l = parseLang(part.trim());
    if (l) return l;
  }
  return "en";
}

const I18nContext = createContext<{ lang: Lang; t: Translate }>({
  lang: "en",
  t: translator("en"),
});

export function I18nProvider({
  lang,
  children,
}: {
  lang: Lang;
  children: ReactNode;
}) {
  return (
    <I18nContext.Provider value={{ lang, t: translator(lang) }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
