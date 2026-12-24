import type { ConceptId, LessonId } from "./types";

/** Small pictures for learners who read little or not yet. Only for ideas a picture shows well. */
export const PICTURES: Partial<Record<ConceptId, string>> = {
  hello: "👋", goodMorning: "🌅", goodEvening: "🌙", goodbye: "🚪", howAreYou: "💬", fineThanks: "😊", seeYouTomorrow: "🔜",
  whatsYourName: "❓", myNameIs: "📛", niceToMeet: "🤝", whereFrom: "🌍", iAmFrom: "🏠", doYouSpeak: "🗣️", iSpeakLittle: "🤏",
  please: "🙏", thankYou: "💐", youreWelcome: "😄", sorry: "🙈", yes: "👍", no: "👎", iDontUnderstand: "🤷", canYouRepeat: "🔁",
  one: "1️⃣", two: "2️⃣", three: "3️⃣", four: "4️⃣", five: "5️⃣", ten: "🔟", howMuch: "💰",
  water: "💧", coffee: "☕", tea: "🍵", bread: "🍞", milk: "🥛", apple: "🍎", iLikeCoffee: "😍",
  aCoffeePlease: "🙋", twoTeas: "🫖", withMilk: "🐄", anythingElse: "🍰", thatsAll: "✋", theBill: "🧾", delicious: "😋",
  mother: "👩", father: "👨", sister: "👧", brother: "👦", friend: "🧑‍🤝‍🧑", thisIsMother: "🤱", iHaveBrother: "👬",
  station: "🚉", hotel: "🏨", toilet: "🚻", left: "⬅️", right: "➡️", whereStation: "🗺️", itsLeft: "👈",
  now: "👇", monday: "📅", whatTime: "🕰️", threeOclock: "🕒",
};

export const LESSON_PICTURES: Record<LessonId, string> = {
  greetings: "👋", introductions: "😊", courtesy: "💐", numbers: "🔢", food: "🍎", cafe: "☕", family: "👨‍👩‍👧", directions: "🧭", time: "⏰",
};
