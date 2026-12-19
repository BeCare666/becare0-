import type { PagesDict } from './fr';

export const pagesEn: PagesDict = {
  back: 'Back', otherSolutions: 'Other solutions', otherSectors: 'Other industries', unavailable: 'This content is temporarily unavailable. Please try again in a moment.',
  aside: { title: 'Talk it over with us', text: 'Describe your situation in a few lines. That is enough for a first conversation.' },
  solutions: { title: 'Solutions that start from your daily work', text: 'Several ways to step in, depending on where you stand. You can start with any of them.' },
  sectors: { title: 'Every trade has its repetitive tasks', text: 'Here is what we look at first, depending on your activity.' },
  method: {
    title: 'Five steps, from the field to autonomy', text: 'The same method for a team of three or for an institution. Only the size of the steps changes.',
    you: 'Your part', result: 'What you have at the end',
    steps: [
      ['Listen', 'We spend time with the people who do the work. We look at their actions, their files and their workarounds, without judging.', 'Open the door and let your teams know.', 'A faithful description of the situation.'],
      ['Map', 'Every step is laid out: who does what, with which tool, and where information gets lost or repeated.', 'Review and correct what we understood.', 'A diagram everyone can read.'],
      ['Prioritise', 'We rank projects by gain and effort. Some are not worth it, and we say so.', 'Choose where to start.', 'A roadmap and a quote.'],
      ['Set up', 'We move in small steps. Your teams try each version before we move on to the next.', 'Test and say what is wrong.', 'A tool that is used, not just delivered.'],
      ['Hand over', 'We train the teams, leave short guides and check in after a few weeks of use.', 'Name a person in charge.', 'A team able to carry on without us.'],
    ],
  },
  about: {
    title: 'We help businesses work better with digital tools',
    text: 'Artificial intelligence has changed the game. Building a website or an app is now faster. Knowing what to build, why, and how to get it adopted is still the real work.',
    beliefsTitle: 'What guides our work',
    beliefs: [
      ['The need before the tool', 'We do not sell software. We look for what saves you time, even if the answer is to buy nothing.'],
      ['People stay in charge', 'An automation prepares, sorts and reminds. Decisions that commit your business remain yours.'],
      ['Plain words', 'If we cannot explain a solution without jargon, it is not ready yet.'],
      ['Autonomy as the goal', 'A successful project is one your teams keep running themselves.'],
    ],
    team: 'The team',
  },
  trainings: { title: 'Courses', text: 'Short, practical courses to move forward on your own.', empty: 'No course is open at the moment.', others: 'Other courses', join: 'Ask for a place', joinText: 'Leave your details. We will reply with dates and terms.' },
  price: { label: 'Price', from: 'From', quote: 'On quote', duration: 'Duration' },
  landing: { diagnostic: 'Take the free assessment', booking: 'Book a meeting', contact: 'Write to us' },
  work: { title: 'Our work', text: 'Projects carried out with our clients, presented with their agreement.', empty: 'No project has been published yet. Write to us: we will talk about your project rather than ours.', visit: 'See the project', client: 'Client' },
  resources: { title: 'Resources', text: 'Short guides, to use with or without us.', empty: 'No article has been published yet.', read: 'Read the guide', published: 'Published on', others: 'Read next' },
  faq: { title: 'Common questions', text: 'Is yours missing? Ask us directly.' },
  testimonials: 'What they say',
  figures: 'BeCare in figures',
  form: {
    name: 'Name', email: 'Email', phone: 'Phone', company: 'Company', optional: 'optional', subject: 'Subject', choose: 'Choose a subject', other: 'Something else',
    consent: 'I agree that BeCare may use this information to reply to me.', privacy: 'Read the privacy policy', sending: 'Sending…',
    errors: { network: 'This was not sent: no connection. Your details are still here, please try again.', many: 'Too many attempts in a short time. Wait a minute, then try again.', invalid: 'Check the fields: something is incomplete or incorrect.', other: 'This was not sent. Your details are still here, please try again.' },
  },
  contact: {
    title: 'Write to us', text: 'Describe what slows you down. No need to know the solution or the technical terms.',
    direct: 'Reach us directly', message: 'Message', hint: 'For example: the task involved, who handles it and how often.',
    send: 'Send message', sentTitle: 'Message sent', sentText: 'Thank you. Your message has arrived and we will reply to the address you gave.', again: 'Send another message',
  },
  diagnostic: {
    title: 'Where does your business stand?', meta: 'Free digital assessment', text: 'Ten questions about your daily work. At the end: a score, your priorities and a first course of action.',
    how: [
      ['Ten questions, one answer each', 'Pick whatever is closest to your situation. There are no wrong answers.'],
      ['Your details before the result', 'Your name and email let us send you the result and talk it over with you.'],
      ['A transparent score', 'Each answer is worth 0 to 3 points, following fixed rules and without AI. It is a starting point, not an audit.'],
    ],
    start: 'Start', progress: 'Question {n} of {total}', last: 'Last step', previous: 'Previous question',
    contactTitle: 'Where should we send your result?', contactText: 'It will also appear here right after.', sector: 'Industry', chooseSector: 'Choose an industry', otherSector: 'Other industry', submit: 'See my result',
    score: 'Your score', priorities: 'Where to start', solution: 'See the solution', none: 'You picked the most advanced answer everywhere. A conversation will show whether any steps are left to automate.',
    nextTitle: 'Talk it through', nextText: 'We start from your answers to choose the first project together.', restart: 'Start over',
  },
  booking: {
    title: 'Let’s take the time to talk', meta: 'Book a meeting', text: 'A first conversation to understand what slows you down and see whether we can help.',
    loading: 'Looking for available times…', when: 'When?', zoneNote: 'Times are shown in Benin time.', zone: 'Benin time', local: 'Your local time:', day: 'Choose a day', time: 'Choose a time', moreDays: 'See more dates',
    noSlots: 'No times are open for booking at the moment. Tell us when you are available and we will suggest a date.',
    you: 'You', message: 'What you would like to talk about', messageHint: 'A few words are enough to prepare.', availability: 'Your availability', availabilityHint: 'For example: Tuesday mornings or Thursdays after 3 pm. Add what you would like to talk about.',
    submit: 'Request this meeting', pick: 'Choose a day, then a time.', taken: 'This time has just been taken. Please choose another one, your details are still here.',
    sentTitle: 'Request sent', sentText: 'This is not a confirmation yet: we will write to the address you gave to confirm.', home: 'Back to home',
  },
  quote: {
    meta: 'Your quote', title: 'Quote', for: 'For', sent: 'Sent on', valid: 'Valid until',
    expired: 'This quote is no longer valid. Contact us to have it updated.', cancelled: 'This quote has been cancelled. Contact us if you have any question.',
    item: 'Item', amount: 'Amount', deduction: 'In-depth assessment already paid', total: 'Total', notes: 'Terms',
    plan: 'Payment schedule', onAccept: 'On acceptance', due: 'By', paid: 'Paid', left: 'Left to pay',
    acceptTitle: 'Your agreement', accept: 'I have read this quote and accept its content and terms.', acceptButton: 'Accept the quote', accepted: 'Quote accepted on',
    payTitle: 'Pay', online: 'Pay {amount} online', onlineNote: 'Mobile Money or bank card, with FeexPay. The payment is checked with FeexPay before it is recorded.',
    transfer: 'By bank transfer', cash: 'In cash', cashText: 'Write to us to arrange a meeting. A receipt is sent to you as soon as it is recorded.',
    done: 'Everything is paid. Thank you for your trust.', receipts: 'Your receipts', receipt: 'View receipt', print: 'Print',
    loading: 'Loading…', notFound: 'This link does not match any quote. Check that it is complete.',
    paying: 'Payment in progress…', failed: 'The payment was not confirmed. If your account was charged, do not pay again: write to us with the FeexPay reference and we will check.',
    unavailable: 'Online payment is not available yet. You can pay by bank transfer or in cash.', error: 'The operation did not go through. Please try again in a moment.',
    private: 'This link is personal: do not share it.',
    retry: 'Try again',
  },
  deep: {
    meta: 'In-depth assessment', title: 'In-depth assessment', text: 'To go further than the free questionnaire: we study your situation with you.',
    price: 'Price', deduction: 'If you go ahead with us, {amount} is deducted from your first quote.',
    formTitle: 'Order', formText: 'Leave your details, then pay online. We will contact you to plan the next steps.',
    message: 'Your situation', hint: 'A few lines about your business and what you would like to improve.', submit: 'Order and pay',
    unavailable: 'The in-depth assessment is not available at the moment. You can take the free assessment or write to us.',
    free: 'Take the free assessment',
    orderTitle: 'Your order', pending: 'Payment pending', pay: 'Pay {amount}', paidTitle: 'Order paid', paidText: 'Thank you. We will contact you at the address you gave to plan the next steps.',
    doneTitle: 'Assessment completed', cancelledTitle: 'Order cancelled', notFound: 'This link does not match any order. Check that it is complete.',
    teaserTitle: 'Go further', teaserText: 'An in-depth assessment, carried out with you.', teaserCta: 'Discover the in-depth assessment',
  },
  receipt: {
    meta: 'Receipt', title: 'Receipt', number: 'No.', date: 'Payment date', from: 'Issued by', to: 'Received from', object: 'For', amount: 'Amount received',
    method: 'Payment method', methods: { FEEXPAY: 'Online payment (FeexPay)', TRANSFER: 'Bank transfer', CASH: 'Cash' }, quote: 'Quote', deep: 'In-depth assessment',
    print: 'Print or save as PDF', notFound: 'This link does not match any receipt. Check that it is complete.',
  },
  unsubscribe: {
    meta: 'Unsubscribe', title: 'Stop receiving messages from BeCare',
    text: 'Confirm so that {email} no longer receives prospecting messages from BeCare.', confirm: 'Confirm unsubscribe',
    done: 'Done: {email} will no longer receive prospecting messages from BeCare.',
    notFound: 'This link does not match any address. Check that it is complete.',
  },
  space: {
    title: 'Client area', intro: 'Enter the email address you use with BeCare. We will send you a login link, no password needed.', email: 'Your email', ask: 'Send me my link',
    sent: 'If a project is tracked with this address, an email has just been sent. Its link is valid for 30 minutes and works only once.',
    enter: 'Enter my client area', enterText: 'Your link is ready. You will stay logged in for 30 days on this device.', used: 'This link has expired or has already been used.', again: 'Request a new link',
    loading: 'Loading…', missing: 'This project does not exist, or it is not linked to your address.', retry: 'Try again', back: 'All my projects', logout: 'Log out',
    projects: 'Your projects', quotes: 'Your quotes', receipts: 'Your receipts', see: 'Open', progress: '{done} of {total} steps completed', closed: 'Project completed', live: 'This page updates by itself.',
    quoteStatus: { SENT: 'to be accepted', ACCEPTED: 'accepted', PAID: 'paid', CANCELLED: 'cancelled' },
    steps: 'Steps', due: 'planned for', approved: 'Approved by you on', status: { TODO: 'Coming up', DOING: 'In progress', REVIEW: 'Waiting for your approval', DONE: 'Completed' },
    approve: 'Approve this step', approveNote: 'We keep the date of your approval. The step can no longer be changed afterwards.', approveConfirm: 'I approve', change: 'Request a correction', changeLabel: 'What needs to be corrected?', changeSend: 'Send my request', cancel: 'Cancel',
    thread: {
      title: 'Messages', label: 'Write to the team', hint: 'JPG, PNG, WebP, PDF, Word, Excel or PowerPoint. Up to 5 files, 10 MB each.', attach: 'Attach a file', files: 'Files to send', remove: 'Remove',
      send: 'Send', sending: 'Sending…', empty: 'No messages yet.', download: 'Download', tooBig: '“{name}” is larger than 10 MB.', tooMany: 'You can attach up to 5 files per message.',
    },
    errors: { many: 'Too many attempts. Wait a minute, then try again.', size: 'One of the files is larger than 10 MB.', invalid: 'Check your message or the format of your files.', other: 'That did not work. Check your connection, then try again.' },
  },
  legal: {
    title: 'Legal notice', publisher: 'Site publisher', hosting: 'Hosting', rights: 'Intellectual property',
    fields: { name: 'Name', form: 'Legal form', rccm: 'Trade register (RCCM)', ifu: 'Tax ID (IFU)', address: 'Address', director: 'Publication manager' },
    hostingText: 'The site is hosted by Vercel Inc. (vercel.com). Its programming interface is hosted by Render (render.com) and its database by TiDB Cloud (pingcap.com).',
    rightsText: 'The texts, logo and graphic elements of this site belong to BeCare unless stated otherwise. Any reproduction requires written permission.',
  },
  privacy: {
    title: 'Privacy', updated: 'Version of 19 December 2026',
    body: `
This page explains what information we receive through this site, why, and what you can request.

## What we receive
When you write to us, request a meeting or take the assessment: your name, email, message and, if you provide them, your phone number and company. We also keep proof of your consent: date, IP address and browser used.

Depending on the form, we also receive the time you chose, or your assessment answers, your industry and the calculated result. If you arrive from one of our ads, we note which one.

When you accept a quote, we keep the date, IP address and browser used, as proof of your agreement. When you pay, we record the amount, date, payment method and transaction reference. Card and Mobile Money numbers are entered at FeexPay: we do not receive them.

If you follow a project in the client area, we keep your messages, the files you send and your step approvals, with their date, the IP address and browser used. These files are visible only to you and the BeCare team.

## Why
To answer your request and follow up on our exchanges. We do not use this information for advertising, and we do not sell it.

## For how long
Three years at most after our last exchange, then it is deleted. You can ask for earlier deletion. Accepted quotes, payments and receipts are accounting records: they are kept as long as the law requires.

## Who can access it
The BeCare team, and the technical services needed to run the site: Vercel and Render (hosting), TiDB Cloud (database), Brevo (email delivery), Cloudinary (file storage) and FeexPay (online payments). Some of these services may process data outside your country.

## Cookies
The public pages set no cookies, and the site uses no audience measurement tool. During the assessment, your answers stay in your browser tab until you send them. A login cookie is set only if you enter the client area, for 30 days at most, or the administration area.

## Your rights
You can ask to see, correct or delete your information, or withdraw your consent, from the [contact page](/contact). If our answer does not satisfy you, you can turn to the data protection authority in your country. In Benin, this is the APDP (Autorité de Protection des Données à caractère Personnel).
`,
  },
};
