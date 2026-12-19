import type { Dict } from './fr';
import { pagesEn } from './pages.en';

export const en: Dict = {
  pages: pagesEn,
  meta: {
    title: 'BeCare · Digital transformation and automation for businesses',
    description: 'BeCare helps businesses go digital, modernise the way they work and automate their repetitive tasks.',
  },
  a11y: { skip: 'Skip to content', main: 'Main navigation', mobile: 'Mobile navigation', openMenu: 'Open menu', closeMenu: 'Close menu', language: 'Language', home: 'BeCare, home' },
  cta: { book: 'Book a meeting', diagnostic: 'Take the free assessment', bar: 'Free digital assessment', all: 'See all solutions' },
  nav: {
    home: 'Home', menu: 'Menu', book: 'Meeting', diagnostic: 'Assessment',
    groups: {
      solutions: {
        title: 'Solutions', feature: ['Where should you start?', 'About ten questions to find your priorities.', 'Take the assessment'],
      },
      sectors: {
        title: 'Industries', feature: ['Not on the list?', 'Tell us about a typical day and we will start from there.', 'Write to us'],
      },
      company: {
        title: 'BeCare', feature: ['Let’s talk about your business', 'A first conversation to understand what slows you down.', 'Book a meeting'],
        items: {
          about: ['About', 'Who we are'],
          method: ['Our method', 'Five steps, from the field to autonomy'],
          work: ['Our work', 'What we have put in place'],
          trainings: ['Courses', 'Learn with us'],
          resources: ['Resources', 'Practical guides and advice'],
          faq: ['Common questions', 'Answers before you start'],
          contact: ['Contact', 'Write to us'],
        },
      },
    },
  },
  hero: {
    title: 'Your business moves forward.\nWe take care of the repetitive work.',
    text: 'Invoices, reminders, reports: it all moves by itself. You keep the decisions.',
    scene: 'Animated illustration: emails, invoices, messages and orders enter a digital network and come out processed.',
  },
  flow: {
    label: 'Automation examples', trigger: 'Trigger', auto: 'Automatic', human: 'You decide',
    items: [
      { tab: 'Invoice', steps: ['An invoice arrives by email', 'Amount and due date are read', 'The expense is filed in accounting', 'You approve the payment'] },
      { tab: 'Reminder', steps: ['A payment is overdue', 'A polite reminder goes to the client', 'No reply? A second one follows', 'You only call if needed'] },
      { tab: 'Report', steps: ['Friday, 5 pm', 'The week’s sales are gathered', 'The report is laid out', 'You read it, it’s ready'] },
    ],
  },
  platform: {
    title: 'The platform at work', pause: 'Pause the animation', play: 'Play the animation',
    note: 'Real screens from the BeCare platform, with sample data. The dashboard is in French.',
    items: [
      ['Assessment', 'About ten questions, a score, your priorities.'],
      ['Quote', 'Accepted and paid online.'],
      ['Client area', 'Every step followed live.'],
      ['Dashboard', 'Requests, meetings and projects in one place.'],
    ],
  },
  problems: {
    title: 'Does this sound familiar?',
    text: 'If one of these rings true, there is time to win back.',
    items: [
      ['We type the same figures into three files.', 'Automation'],
      ['To know where a file stands, you have to call someone.', 'Going digital'],
      ['Client reminders go out when someone remembers.', 'Automation'],
      ['We bought software that nobody uses.', 'Training and support'],
      ['The monthly report takes us two days.', 'Automation'],
      ['We want to go digital, but where do we start?', 'Digital assessment'],
    ],
  },
  offers: {
    title: 'How we can help',
    more: 'Learn more',
  },
  automation: {
    title: 'What can run without you',
    items: [
      ['Sales', 'Quotes followed up'],
      ['Customer service', 'Simple replies sent'],
      ['Accounting', 'Invoices read and filed'],
      ['Stock', 'Alerts before you run out'],
      ['Human resources', 'Leave approved online'],
      ['Management', 'Report ready every week'],
    ],
    more: 'See how we automate',
  },
  whatsapp: { label: 'Message us on WhatsApp', message: 'Hello BeCare, I am writing from your website.' },
  before: {
    title: 'Same order, two different days',
    text: 'An order arrives on WhatsApp. Switch modes.',
    manual: 'By hand', automated: 'Automated', you: 'To do', done: 'Runs itself', left: 'steps to do', leftOne: 'step to do',
    steps: ['Read the customer’s message', 'Check the stock', 'Copy out the order', 'Prepare the invoice', 'Send the invoice', 'Notify the courier', 'Approve the order'],
  },
  method: {
    title: 'From the field to autonomy',
    steps: ['Listen', 'Map', 'Prioritise', 'Set up', 'Hand over'],
  },
  diagnostic: {
    title: 'Where does your business stand?',
    text: 'About ten questions, a score, your priorities.',
    sample: 'Sample question', question: 'How do you track unpaid invoices?',
    options: ['On paper or from memory', 'In a spreadsheet', 'In software', 'Reminders go out on their own'],
    note: 'Free. Scoring follows fixed rules, without AI.',
  },
  faq: {
    title: 'Before you start',
  },
  final: { title: 'Which task would you love to never do again?', text: 'Tell us about it. It is often the best place to start.' },
  footer: { tagline: 'Digital transformation and automation for businesses.', rights: 'All rights reserved.', space: 'Client area', legal: 'Legal notice', privacy: 'Privacy' },
  notFound: { title: 'Page not found', text: 'The address may be incomplete, or the page may have moved.', back: 'Back to home' },
};
