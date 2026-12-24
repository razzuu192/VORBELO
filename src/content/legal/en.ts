import type { LegalTexts } from "./types";

export const en: LegalTexts = {
  terms: `
These terms are an agreement between you and {{name}} ("we"), who runs Vorbelo. By using Vorbelo you accept them.

## What Vorbelo is
Vorbelo is a free website for learning languages. It has lessons, exercises, an AI teacher and voice practice. There are no subscriptions, paid features or locked lessons. Some features depend on outside services and may be unavailable at times; the site tells you when that is so.
Vorbelo is a learning aid. It does not issue recognised certificates, and it does not replace a teacher, a sworn translator or an official language exam.

## Age
Anyone can use the lessons, exercises and listening. Vorbelo AI, the microphone and accounts are for people aged 16 or over. If you are under 16, please do not use them, even with a parent's help, until we can verify a parent's permission.

## Your account
An account is optional. Give an email address you control, keep your password to yourself and tell us if you think someone else is using your account. You can delete your account at any time in Settings.

## Fair use
Please do not:
- break the law or the rights of others with Vorbelo;
- try to get around limits, security or age checks, or overload the service;
- use Vorbelo AI to produce harmful, hateful, sexual or deceptive content;
- copy the service automatically or resell it.
We may limit or close an account that seriously or repeatedly breaks these rules. Where we can, we will tell you why and give you the chance to respond.

## Vorbelo AI and voice scores
Answers from Vorbelo AI and pronunciation scores are produced automatically and can be wrong. Do not rely on them for anything important, such as legal, medical or official texts. See the AI Transparency Notice.
Vorbelo AI runs on a language model from {{ai}}. Your messages and the lesson you are on are sent to that company to produce the answer. Your name, email address and account are not.

## Your texts and our content
What you write stays yours. We use it only to give you the answer you asked for, as described in the Privacy Policy. The lessons, design and code of Vorbelo belong to us or are used under licence. You may use the lessons for your own learning and in a classroom.

## Coins, levels and boosts
Coins, levels and boosts are only part of the game inside Vorbelo. You earn coins by learning. They cannot be bought, sold, transferred or exchanged for money, a donation does not give you any, and no lesson depends on them. We may change how many you earn or what they buy.

## Donations
Donations are voluntary gifts made on separate services: {{donations}}. They buy nothing and unlock nothing. We are not a registered charity, and donations are not presented as tax-deductible.

## Our responsibility
We run Vorbelo with reasonable care but cannot promise that it will always be available or free of mistakes. Nothing in these terms limits liability that the law does not allow us to limit, or takes away rights that consumer law gives you.

## Changes
We may change Vorbelo or these terms. We will show important changes on the site before they apply. If you do not agree, you can stop using Vorbelo and delete your account.

## Law and disputes
Romanian law applies. If you are a consumer living in another EU country, you also keep the protection of the mandatory rules of that country, and you may go to the courts where you live. Please write to us first at {{contact}}. Consumers in Romania can also contact the National Authority for Consumer Protection (ANPC, anpc.ro).
`,
  privacy: `
This policy explains what personal data Vorbelo uses, why, and what you can do about it.

## Who is responsible
The controller is {{name}}, {{address}}. For privacy questions write to {{privacy}}.

## In short
- You can use the lessons without an account. Your progress then stays in your browser.
- We have no advertising, analytics or tracking, and we do not sell data.
- We do not store your recordings or your conversations with Vorbelo AI.

## Data we use and why
- Visiting the site: our hosting provider processes your IP address and technical request data to deliver pages and keep them secure. Legal basis: our legitimate interest in running a safe service (GDPR Art. 6(1)(f)).
- Fair-use limits: we store a scrambled code made from your IP address, and a counter, for at most one day. We cannot read the address back from it. Legal basis: legitimate interest in preventing abuse and controlling costs.
- Account: email address, a protected (hashed) form of your password, creation date, sign-in sessions and your learning progress. Legal basis: the agreement with you (Art. 6(1)(b)).
- Password recovery: your email address is passed to our email provider to send a link. Legal basis: the agreement with you.
- Vorbelo AI: your messages, the lesson you are on, your two languages and the phrases you have met are sent to our AI provider to produce an answer. We send no name, email address or account number. Legal basis: the agreement with you, since you asked for the answer.
- Voice practice: when you press record, the recording is sent to our speech provider to be turned into text and assessed, then discarded. We do not create voiceprints or identify anyone by voice. Legal basis: your consent (Art. 6(1)(a)), which you can withdraw in Settings.
- Reports about AI replies: the reply you reported, the reason and the language. Legal basis: legitimate interest in keeping the service safe.
Please do not put health details, beliefs or other sensitive information, or data about other people, in messages.

## Age
We ask only whether you are 16 or over. The answer stays on your device and we do not ask for a date of birth. Features that send data to other companies are off for under-16s.

## Who receives data
We use these companies to run the service. Some appear only once the matching feature is switched on:
- hosting and database: {{hosting}};
- Vorbelo AI: {{ai}}, United States;
- voice: Microsoft Azure AI Speech, in the region we configure (we intend to use an EU region);
- password emails: Resend (United States).
Donation services ({{donations}}) are separate controllers. We send them nothing; you deal with them directly if you open their pages.

## Data leaving the EEA
Some providers are in, or can be reached from, the United States. Transfers rely on the European Commission's standard contractual clauses or, where the provider is certified, the EU-US Data Privacy Framework. Ask us for a copy of the safeguards.

## How long we keep data
- Account and progress: until you delete the account.
- Sign-in sessions: up to 30 days. Password reset links: 30 minutes.
- Fair-use counters: up to one day.
- Reported AI replies: 90 days.
- Recordings and AI conversations: not stored by us. Our providers may keep them for a limited time under their own terms, for example to detect abuse.
Expired data is removed by a daily clean-up. Backups made by our hosting provider may contain deleted data until they expire: {{backups}}.

## Your rights
You can ask to see, correct, delete, restrict or move your data, object to our use of it, and withdraw consent at any time. Most of this is in Settings: you can download or delete everything yourself. For anything else write to {{privacy}}. We answer within one month, free of charge.
You can complain to the Romanian data protection authority (ANSPDCP, dataprotection.ro) or to the authority where you live.

## Automated decisions
Vorbelo does not make decisions about you that have legal or similarly important effects. Exercise and pronunciation scores only help you learn.

## Security
Connections are encrypted. Passwords are stored only in hashed form, sessions are protected against theft by scripts, and access to data is limited. No system is perfectly safe; if a breach puts you at high risk, we will tell you.
`,
  ai: `
Vorbelo uses artificial intelligence in two places. This notice says where, how, and what its limits are.

## Vorbelo AI, the teacher
You are talking to a computer program, not a person. It is based on a large language model from {{ai}}. It receives your message, your interface language, the language you are learning, your current lesson or exercise and the phrases you have met.
It can be wrong, including about grammar and translation, and may sound sure when it should not. Check anything important with a teacher or a dictionary.

## Voice
- Speech is turned into text, and pronunciation is assessed, by Microsoft Azure AI Speech. The scores are estimates. Noise, the microphone and less common accents can lower them unfairly.
- Read-aloud voices are synthetic. No real person is speaking.
- Some voices in your browser work online. Then the browser sends the text being read, but not who you are on Vorbelo, to its maker, such as Google or Microsoft.
- If the site uses your browser's own speech recognition instead, only words are recognised and no pronunciation score is shown.

## What AI is not used for
- It does not grade you for a school, employer or authority, and does not decide what you may access.
- It does not try to detect emotions or identify you.
- Lessons were drafted with the help of AI and have not yet been checked by native-speaking teachers. The course page says so.
- We do not use your messages or recordings to train AI models.

## Safety
The teacher is instructed to keep to language learning, to avoid harmful or adult content, not to ask for personal details, and to point people in danger to real help. It is for people aged 16 or over. Safeguards reduce risk but do not remove it.

## Report a problem
Use the Report button under any reply, or write to {{contact}}. A person reviews reports.
If you are in danger, call 112 (in the EU) or your local emergency number. Vorbelo AI is not an emergency service.
`,
  cookies: `
Vorbelo stores only what it needs to work. There are no advertising, analytics or social media cookies, so there is no cookie banner. If that ever changes, we will ask you first.

## Cookies
- NEXT_LOCALE: remembers your interface language. Kept for one year.
- lingua_welcome: remembers that you chose to continue without an account, so the sign-in screen is not shown again. Set only when you choose this. Kept for one year.
- __Host-lingua (or lingua_session in test environments): keeps you signed in. Set only when you sign in. Kept for up to 30 days, or until you sign out.

## Storage in your browser
- lingua:progress: your lessons, words, goal, coins, boosts and current course.
- lingua:prefs: theme, animation, voice and accent choices, your age group, microphone consent, and a random device label used to combine progress correctly.
- Offline copies: Vorbelo's own files and recently opened pages, so lessons work without a connection.
These stay until you delete them.

## How to delete them
Go to Settings and choose "Delete data on this device", or clear the site's data in your browser. If you block storage, lessons still work, but your progress is lost when you close the page.

## Other sites
Links to other sites, such as donation services, open pages with their own cookies and policies.
`,
  deletion: `
You can delete your data yourself at any time. You do not need to give a reason.

## Delete your account
- Sign in and open Settings, then Account.
- If you like, first choose "Download all account data".
- Choose "Delete account" and confirm with your password.
Your email address, password hash, sessions and synced progress are removed from our database at once. This cannot be undone. Copies in our hosting provider's backups disappear when the backups expire: {{backups}}.

## Delete data on your device
Open Settings and choose "Delete data on this device". This removes progress, preferences and offline copies from this browser.

## If you cannot sign in
Write to {{privacy}} from the address of the account. We will check that the account is yours without asking for identity documents unless there is real doubt, and reply within one month.

## What is not linked to you
Reported AI replies are stored without your name or account and are deleted after 90 days. Fair-use counters disappear within a day. We cannot find either by your name.
`,
  copyright: `
We respect the work of others. If you believe something on Vorbelo infringes your copyright, tell us.

## What to send
Write to {{contact}} with:
- your name and a way to reach you;
- the work you own or represent;
- the exact page or phrase on Vorbelo;
- why you believe the use is not allowed;
- a statement that what you say is accurate and made in good faith.

## What happens next
We confirm that we received your message, review it and tell you what we decided and why. If the complaint is well founded, we remove or change the content. If you disagree, reply and a person will look again. You can also go to court.

## Our sources
Lesson texts were written for Vorbelo. Single words and everyday phrases are not copied from other courses. Fonts and software are used under open licences, listed under Open Source Licenses.
`,
  contact: `
## Who runs Vorbelo
- Name: {{name}}
- Address: {{address}}
- Registration and tax details: {{registration}}

## How to reach us
- General questions, mistakes in lessons, accessibility and copyright: {{contact}}
- Privacy: {{privacy}}

## Accessibility
We aim for WCAG 2.2 level AA. Everything that uses voice also works with text. If something blocks you, write to us and tell us which page and which assistive technology you use.

## Security
If you find a security problem, write to {{contact}} and give us reasonable time to fix it before you publish it. Please do not open other people's data.

## Authorities
- Consumer protection: ANPC, anpc.ro
- Data protection: ANSPDCP, dataprotection.ro
`,
};
