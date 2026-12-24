import type { PagesDict } from './fr';
import { storiesEn } from './stories.en';

export const pagesEn: PagesDict = {
  stories: storiesEn,
  story: {
    before: 'Before', after: 'After', example: 'Example', prices: 'The price', pricesText: 'Starting prices. The quote is set after a first conversation.', status: 'Status',
    invoiceStatus: '[TO CONFIRM: approval status / approved partner]', legal: 'Please check regulatory information with the tax authority of your country.', trainingPrice: 'From [TO COMPLETE: price of the training day]',
  },
  pricing: {
    title: 'Clear prices, before we start', text: 'Every price is a starting point. You receive a detailed quote and you keep the decision.',
    metaTitle: 'Prices: website, app and automation', metaText: 'Prices for website creation, online shops, mobile apps and task automation for small businesses, in euros and FCFA.',
    currency: 'Currency', from: 'From', free: 'Free', month: 'per month', start: 'Get started', projects: 'Automation', tools: 'Web and mobile tools', plans: 'Support after delivery',
    items: {
      express: ['Express assessment', 'A first overview and your priorities.', '0', '0'],
      audit: ['In-depth audit', 'Your situation studied with you. Deducted if you sign a project.', '150000', '250'],
      sprint: ['Automation sprint', 'One task automated in 30 days.', '400000', '1200'],
      pack: ['Automation pack', 'Three to five tasks, automated and connected.', '1500000', '4000'],
      site: ['Professional website that works', 'It answers your customers and passes on their requests.', '600000', '1200'],
      shop: ['Online shop or ordering platform', 'Your customers order and pay online.', '1200000', '2500'],
      custom: ['Custom platform or app', 'For a need no existing tool covers. On quote.', '3000000', '5000'],
      essential: ['Essential', 'To keep your tools running. [TO COMPLETE: what the plan includes]', '50000', '200'],
      steering: ['Steering', 'To follow results and adjust. [TO COMPLETE: what the plan includes]', '150000', '350'],
      partner: ['Partner', 'To keep automating, month after month. [TO COMPLETE: what the plan includes]', '400000', '800'],
    },
    termsTitle: 'Good to know',
    terms: ['A 50% deposit is due at the start.', 'You pay by card, bank transfer or mobile payment (Mobile Money).', 'Prices do not include the cost of third-party tools, unless stated otherwise.', 'FCFA and euro prices are two separate price lists, not a conversion.'],
  },
  topics: { invoice: 'Free e-invoicing check (15 min)', audit: 'Free audit of your online presence' },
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
    title: 'We help businesses run without carrying everything themselves',
    text: 'We build web and mobile tools and automate what keeps coming back. You keep the decision.',
    metaTitle: 'About: who is behind BeCare', founderTitle: 'The founder', founder: { name: '[TO COMPLETE: founder’s name]', role: '[TO COMPLETE: role]', bio: '[TO COMPLETE: background, in a few sentences]', photo: '[TO COMPLETE: photo]' },
    missionTitle: 'Our mission', mission: 'To give managers and their teams back the time taken by repetitive tasks, with simple tools that people really use.',
    whereTitle: 'Where and how we work',
    where: [['Everywhere', 'We work with businesses in every country, in French and in English.'], ['Remotely', 'Meetings by video call and quick exchanges on WhatsApp.'], ['Our hours', 'We work on GMT+1. When you book, the time in your country is shown too.']],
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
  programs: {
    title: 'BeCare Programmes', text: 'Support from BeCare for businesses that want to move forward, even on a limited budget.', empty: 'No programme is open at the moment.', others: 'Other programmes',
    status: { soon: 'Opening soon', open: 'Applications open', full: 'Full', closed: 'Ended' },
    price: 'Your contribution', month: 'per month', during: 'For {n} months, {total} in total', once: 'One single payment', about: 'about {eur}',
    dates: 'Programme dates', datesText: 'From {from} to {to}', datesSoon: 'To be announced soon', places: 'Places', placesText: '{left} of {n} available',
    included: 'What you receive', commitments: 'What you do in return',
    join: 'Join the programme', joinText: 'Tell us about your business and what you need. We review every application before replying. You pay nothing today.',
    message: 'Your business and your need', hint: 'For example: what you do, your city, what you want to set up and why.',
    terms: 'I have read the programme terms and I accept the commitments requested.', send: 'Send my application', conflict: 'Applications have just closed.',
    sentTitle: 'Application sent', sentText: 'Thank you. We are reviewing your request and will reply to the address you gave.',
    notOpen: { soon: 'Applications are not open yet. Write to us to be notified.', full: 'All places are taken. Write to us to hear about the next programme.', closed: 'This programme has ended. Write to us to hear about the next one.' },
    write: 'Write to us', share: 'Share this programme', shareText: 'BeCare helps businesses fund their digital project:',
  },
  price: { label: 'Price', from: 'From', quote: 'On quote', duration: 'Duration' },
  landing: { diagnostic: 'Take the free assessment', booking: 'Book a meeting', contact: 'Write to us' },
  work: {
    title: 'Our work', text: 'The problem, what we put in place and the result. Nothing else.', metaTitle: 'Our work: websites, platforms and automations', empty: 'No project has been published yet.', visit: 'See the project', client: 'Client', all: 'See our work',
    parts: ['Problem', 'What we put in place', 'Measured result', 'Testimonial'],
    own: {
      name: 'The BeCare platform', sector: 'Business services', country: 'International', result: '[TO COMPLETE: measured result]',
      excerpt: 'Assessment, meetings, quotes, payment and project tracking in one place.',
      study: ['Requests, meetings, quotes and payments had to follow on from each other, with nothing copied from one tool to another.', 'A complete platform, in French and English: online assessment, booking, quotes accepted and paid online, receipts, a client area and a dashboard.', '[TO COMPLETE: measured result, before / after]', '[TO COMPLETE: testimonial, name and role]'],
    },
    next: { name: '[TO COMPLETE: project name]', sector: '[TO COMPLETE: industry]', country: '[TO COMPLETE: country]', result: '[TO COMPLETE: result]', excerpt: '[TO COMPLETE: screenshot and project summary]', study: ['[TO COMPLETE: the client’s problem]', '[TO COMPLETE: what we put in place]', '[TO COMPLETE: measured result, before / after]', '[TO COMPLETE: testimonial, name and role]'] },
  },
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
    direct: 'Reach us directly', hoursTitle: 'Opening hours', hours: '[TO COMPLETE: opening days and hours] (GMT+1)', gabonTitle: 'Other number', gabon: '[TO COMPLETE: other phone number]', message: 'Message', hint: 'For example: the task involved, who handles it and how often.',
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
    loading: 'Looking for available times…', when: 'When?', zoneNote: 'Times are in GMT+1. Your local time appears as soon as you choose a slot.', zone: 'GMT+1', local: 'Your local time:', day: 'Choose a day', time: 'Choose a time', moreDays: 'See more dates',
    noSlots: 'No times are open for booking at the moment. Tell us when you are available and we will suggest a date.',
    you: 'You', message: 'What you would like to talk about', messageHint: 'A few words are enough to prepare.', availability: 'Your availability', availabilityHint: 'For example: Tuesday mornings or Thursdays after 3 pm. Add what you would like to talk about.',
    submit: 'Request this meeting', pick: 'Choose a day, then a time.', taken: 'This time has just been taken. Please choose another one, your details are still here.',
    sentTitle: 'Request sent', sentText: 'This is not a confirmation yet: we will write to the address you gave to confirm.', home: 'Back to home',
  },
  quote: {
    meta: 'Your quote', title: 'Quote', for: 'For', sent: 'Sent on', valid: 'Valid until',
    expired: 'This quote is no longer valid. Contact us to have it updated.', cancelled: 'This quote has been cancelled. Contact us if you have any question.',
    item: 'Item', amount: 'Amount', deduction: 'In-depth assessment already paid', support: 'Share covered by BeCare', total: 'Total', notes: 'Terms',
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
    title: 'Legal notice', metaText: 'Publisher of the BeCare website, hosting and intellectual property.', publisher: 'Site publisher', hosting: 'Hosting', rights: 'Intellectual property',
    fields: { name: 'Name', form: 'Legal form', rccm: 'Trade register (RCCM)', ifu: 'Tax ID (IFU)', address: 'Address', director: 'Publication manager' },
    hostingText: 'The site is hosted by Vercel Inc. (vercel.com). Its programming interface is hosted by Render (render.com) and its database by TiDB Cloud (pingcap.com).',
    rightsText: 'The texts, logo and graphic elements of this site belong to BeCare unless stated otherwise. Any reproduction requires written permission.',
  },
  privacy: {
    title: 'Privacy', metaText: 'The information BeCare receives through this site, how it is used, how long it is kept, and your rights.', updated: 'Version of 24 December 2026',
    body: `
This page explains what information we receive through this site, why, and what you can request.

## What we receive
When you write to us, request a meeting, take the assessment or apply to a programme: your name, email, message and, if you provide them, your phone number and company. We also keep proof of your consent: date, IP address and browser used.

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
The public pages set no cookies. We only count how many times a day certain actions happen: a click on WhatsApp, an assessment started or finished, a meeting or audit request. This counter keeps neither your identity, nor your IP address, nor your path through the site. During the assessment, your answers stay in your browser tab until you send them. A login cookie is set only if you enter the client area, for 30 days at most, or the administration area.

## Your rights
You can ask to see, correct or delete your information, or withdraw your consent, from the [contact page](/contact). If our answer does not satisfy you, you can turn to the data protection authority in your country. In Benin, this is the APDP (Autorité de Protection des Données à caractère Personnel).
`,
  },
};
