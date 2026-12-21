import type { Dict } from './fr';
import { pagesEn } from './pages.en';

export const en: Dict = {
  pages: pagesEn,
  meta: {
    title: 'BeCare · Web and mobile tools, task automation for small businesses',
    description: 'Website creation, online shops, mobile apps and task automation for small businesses in Cotonou, Libreville and remotely. You keep the decision.',
  },
  a11y: { skip: 'Skip to content', main: 'Main navigation', mobile: 'Mobile navigation', openMenu: 'Open menu', closeMenu: 'Close menu', language: 'Language', home: 'BeCare, home' },
  cta: {
    book: 'Book a meeting', diagnostic: 'Take the free assessment', bar: 'Free digital assessment', all: 'See all solutions',
    needTool: 'I need a web or mobile tool', needAuto: 'I want to automate my tasks', quick: 'Take the free assessment (3 min)',
    whatsapp: 'Message us on WhatsApp', invoice: 'Free e-invoicing check (15 min)', pricing: 'See prices',
  },
  nav: {
    links: { work: 'Our work', pricing: 'Prices', resources: 'Resources' },
    more: 'Also',
    offers: {
      invoiceGabon: ['E-invoicing · Gabon', 'Get ready without changing everything'],
      invoiceBenin: ['E-invoicing · Benin', 'Connect your tools to e-MECeF'],
      commerce: ['Retail', 'From the order to the Monday report'],
      schools: ['Schools', 'Enrolment, fees, receipts'],
      firms: ['Professional firms', 'Meetings, quotes, invoices'],
      automation: ['Automation', 'Repetitive tasks get done without you'],
      platforms: ['Web and mobile platforms', 'Website, shop or custom tool'],
      training: ['Training', 'AI at work, in one day'],
      app: ['Mobile app', 'For your customers and teams'],
    },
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
    title: 'Your business keeps running.\nEven when you are away.',
    text: 'We build your web and mobile tools and automate what keeps coming back: orders, invoices, reminders, reports. You keep the decision.',
    scene: 'Animated illustration: emails, invoices, messages and orders enter a digital network and come out processed.',
  },
  flow: {
    label: 'Automation examples', trigger: 'Trigger', auto: 'Automatic', human: 'You decide',
    items: [
      { tab: 'Invoice', steps: ['An invoice arrives by email', 'Amount and due date are read', 'The expense is filed in accounting', 'You approve the payment'] },
      { tab: 'Reminder', steps: ['A payment is overdue', 'A polite reminder goes to the client', 'No reply? A second one follows', 'You only call if needed'] },
      { tab: 'Report', steps: ['Friday, 5 pm', 'The week’s sales are gathered', 'The report is laid out', 'You read it, it’s ready'] },
      { tab: 'Online order', steps: ['A customer orders on the website', 'They pay by Mobile Money', 'Their invoice is sent', 'The courier is told'] },
    ],
  },
  invoice: {
    title: 'Mandatory e-invoicing: be ready without changing your whole organisation.',
    text: 'BeCare connects your orders, till or software to the required invoicing, then automates what follows: sending to the customer, reminders, reports.',
    gabon: 'Businesses in Gabon', benin: 'Businesses in Benin',
    legal: 'Please check regulatory information with the tax authority (DGI) of your country.',
  },
  build: {
    title: 'What we build',
    items: [
      ['A professional website that answers customers', 'They find the answer without waiting for opening hours.'],
      ['An online shop with Mobile Money', 'The order is paid before you prepare it.'],
      ['A custom platform or app', 'Your team works in one place, even on a phone.'],
      ['Automation of your existing tools', 'You keep your habits, with nothing to copy out.'],
    ],
  },
  trades: {
    title: 'Your trade, from start to finish',
    items: [
      ['Retail and distribution', 'From the WhatsApp order to the Monday report.'],
      ['Private schools', 'From online enrolment to the head’s dashboard.'],
      ['Professional firms', 'From the meeting to the monthly report.'],
    ],
  },
  commitments: {
    title: 'Our commitments',
    items: ['First conversation within 24 hours', 'First automation in 30 days', 'Result measured before / after'],
  },
  training: {
    title: 'AI at work training', text: 'One day, practical uses for your team, and the rules for keeping data safe.', more: 'Discover the training',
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
  whatsapp: { label: 'Message us on WhatsApp', message: 'Hello BeCare, I would like to automate / build a tool for my business.' },
  before: {
    title: 'Same order, two different days',
    text: 'An order arrives on WhatsApp. Switch modes.',
    manual: 'By hand', automated: 'Automated', you: 'To do', done: 'Runs itself', left: 'steps to do', leftNone: 'steps to do',
    steps: ['Read the customer’s message', 'Check the stock', 'Copy out the order', 'Prepare the invoice', 'Send the invoice', 'Notify the courier', 'Approve the order'],
    autoSteps: ['Order placed on the website or the customer’s app', 'Stock checked', 'Order recorded', 'Invoice prepared', 'Invoice sent', 'Courier notified', 'Order approved under your rules'],
  },
  method: {
    title: 'From the field to autonomy',
    receive: 'You receive',
    steps: [
      ['Listen', 'We watch a real working day, with your teams.', 'A written summary of what slows you down'],
      ['Map', 'Every step is drawn: who does what, and where things get copied.', 'The map of how your work gets done'],
      ['Prioritise', 'We rank tasks by time saved and by effort.', 'The list of priorities and a quote'],
      ['Set up', 'Your teams try each version before the next one.', 'Your tools, tested and running'],
      ['Hand over', 'We train the people who will use the tool.', 'Team training and the before / after report'],
    ],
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
  footer: { tagline: 'Web and mobile tools, automation of repetitive tasks. You keep the decision.', countries: 'Where we work', remote: 'And remotely, by video call and WhatsApp', gabon: 'Gabon', benin: 'Benin', rights: 'All rights reserved.', space: 'Client area', legal: 'Legal notice', privacy: 'Privacy' },
  notFound: { title: 'Page not found', text: 'The address may be incomplete, or the page may have moved.', back: 'Back to home' },
};
