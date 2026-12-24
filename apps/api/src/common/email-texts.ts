import { Injectable } from '@nestjs/common';
import { escapeHtml } from '../mail/mail.service';
import type { Locale } from './locale';
import { PrismaService } from './prisma.service';

/**
 * Textes des emails envoyés aux clients, modifiables dans Admin › Paramètres.
 * Les parties calculées (date, lieu, score, montant, numéro) sont ajoutées automatiquement autour de ces textes.
 * Les emails internes à l'équipe et ceux du compte (mot de passe, invitation) restent fixes.
 */
export type Field = 'subject' | 'title' | 'body' | 'cta';
type Texts = Partial<Record<Field, string>>;
interface Template { label: string; note: string; fields: Field[]; fr: Texts; en: Texts }

export const EMAILS = {
  contact: {
    label: 'Message reçu (formulaire de contact)', note: '', fields: ['subject', 'title', 'body'],
    fr: { subject: 'Nous avons bien reçu votre message', title: 'Votre message est bien arrivé', body: 'Merci de nous avoir écrit. Nous le lisons et nous vous répondons à cette adresse.' },
    en: { subject: 'We have received your message', title: 'Your message has arrived', body: 'Thank you for writing to us. We are reading it and will reply to this address.' },
  },
  program: {
    label: 'Candidature à un programme reçue', note: '', fields: ['subject', 'title', 'body'],
    fr: { subject: 'Votre candidature au programme BeCare', title: 'Votre candidature est bien arrivée', body: 'Merci de votre intérêt. Nous étudions votre demande et nous vous répondons à cette adresse. Vous n’avez rien à payer pour le moment.' },
    en: { subject: 'Your application to the BeCare programme', title: 'Your application has arrived', body: 'Thank you for your interest. We are reviewing your request and will reply to this address. There is nothing to pay for now.' },
  },
  booking: {
    label: 'Demande de rendez-vous reçue', note: 'Le créneau choisi est ajouté avant le texte.', fields: ['subject', 'title', 'body'],
    fr: { subject: 'Votre demande de rendez-vous', title: 'Votre demande est bien arrivée', body: 'Ce n’est pas encore une confirmation : nous vous écrivons à cette adresse pour confirmer.' },
    en: { subject: 'Your meeting request', title: 'Your request has arrived', body: 'This is not a confirmation yet: we will write to this address to confirm.' },
  },
  bookingConfirmed: {
    label: 'Rendez-vous confirmé ou déplacé', note: 'La date et le lieu sont ajoutés automatiquement.', fields: ['subject', 'title'],
    fr: { subject: 'Votre rendez-vous est confirmé', title: 'Votre rendez-vous est confirmé' },
    en: { subject: 'Your meeting is confirmed', title: 'Your meeting is confirmed' },
  },
  bookingCancelled: {
    label: 'Rendez-vous annulé', note: 'La date annulée est ajoutée avant le texte ; le bouton mène à la prise de rendez-vous.', fields: ['subject', 'title', 'body', 'cta'],
    fr: { subject: 'Votre rendez-vous est annulé', title: 'Votre rendez-vous est annulé', body: 'Le rendez-vous prévu n’aura pas lieu. Vous pouvez choisir une autre date quand vous le souhaitez.', cta: 'Choisir une autre date' },
    en: { subject: 'Your meeting is cancelled', title: 'Your meeting is cancelled', body: 'The meeting will not take place. You can choose another date whenever you like.', cta: 'Choose another date' },
  },
  diagnostic: {
    label: 'Résultat du diagnostic gratuit', note: 'Le titre, le score et les priorités viennent du calcul ; le bouton mène à la prise de rendez-vous.', fields: ['subject', 'cta'],
    fr: { subject: 'Votre diagnostic digital', cta: 'Prendre rendez-vous' },
    en: { subject: 'Your digital assessment', cta: 'Book a meeting' },
  },
  deep: {
    label: 'Commande de diagnostic approfondi', note: 'Le bouton mène à la page de suivi de la commande.', fields: ['subject', 'title', 'body', 'cta'],
    fr: { subject: 'Votre commande de diagnostic approfondi', title: 'Commande enregistrée', body: 'Nous avons bien reçu votre demande de diagnostic approfondi. Si le paiement n’est pas terminé, vous pouvez le reprendre depuis ce lien.', cta: 'Suivre ma commande' },
    en: { subject: 'Your in-depth assessment order', title: 'Order received', body: 'We have received your request for an in-depth assessment. If the payment is not complete, you can resume it from this link.', cta: 'Follow my order' },
  },
  quote: {
    label: 'Devis envoyé', note: 'Le numéro est ajouté à l’objet ; l’intitulé et le total sont ajoutés avant le texte ; le bouton mène au devis.', fields: ['subject', 'title', 'body', 'cta'],
    fr: { subject: 'Votre devis BeCare', title: 'Votre devis est prêt', body: 'Vous pouvez le consulter, l’accepter puis régler l’acompte depuis ce lien personnel. Gardez-le : il ne doit pas être partagé.', cta: 'Voir mon devis' },
    en: { subject: 'Your BeCare quote', title: 'Your quote is ready', body: 'You can view it, accept it and then pay the deposit from this personal link. Keep it private.', cta: 'View my quote' },
  },
  payment: {
    label: 'Paiement reçu', note: 'Le numéro du reçu est ajouté à l’objet ; le montant et l’objet du paiement sont ajoutés automatiquement ; le bouton mène au reçu.', fields: ['subject', 'title', 'cta'],
    fr: { subject: 'Paiement reçu', title: 'Paiement reçu, merci', cta: 'Voir mon reçu' },
    en: { subject: 'Payment received', title: 'Payment received, thank you', cta: 'View my receipt' },
  },
  clientLogin: {
    label: 'Espace client : lien de connexion', note: 'Le bouton connecte le client. Le lien est valable 30 minutes et ne sert qu’une fois.', fields: ['subject', 'title', 'body', 'cta'],
    fr: { subject: 'Votre lien de connexion BeCare', title: 'Ouvrir votre espace client', body: 'Ce lien est valable 30 minutes et ne sert qu’une fois. Si vous n’avez rien demandé, ignorez cet email.', cta: 'Me connecter' },
    en: { subject: 'Your BeCare sign-in link', title: 'Open your client area', body: 'This link is valid for 30 minutes and works only once. If you did not ask for it, ignore this email.', cta: 'Sign in' },
  },
  projectOpened: {
    label: 'Espace client : projet ouvert', note: 'Le nom du projet est ajouté avant le texte ; le bouton mène au projet.', fields: ['subject', 'title', 'body', 'cta'],
    fr: { subject: 'Suivez votre projet', title: 'Votre espace projet est ouvert', body: 'Vous pouvez y suivre les étapes, nous écrire et nous envoyer des fichiers. Pour vous connecter, saisissez cette adresse email : vous recevrez un lien, sans mot de passe.', cta: 'Voir mon projet' },
    en: { subject: 'Follow your project', title: 'Your project area is open', body: 'You can follow the steps, write to us and send us files. To sign in, enter this email address: you will receive a link, no password needed.', cta: 'View my project' },
  },
  projectNews: {
    label: 'Espace client : nouveauté sur le projet', note: 'Le nom du projet est ajouté à l’objet ; le message ou l’étape concernée est ajouté automatiquement ; le bouton mène au projet.', fields: ['subject', 'title', 'cta'],
    fr: { subject: 'Du nouveau sur votre projet', title: 'Du nouveau sur votre projet', cta: 'Voir mon projet' },
    en: { subject: 'News about your project', title: 'News about your project', cta: 'View my project' },
  },
} satisfies Record<string, Template>;
export type EmailKey = keyof typeof EMAILS;
export const SETTING_KEY = 'emails';
export const MAX_LENGTH: Record<Field, number> = { subject: 150, title: 150, body: 3000, cta: 60 };

/** Texte saisi dans l'admin → HTML : échappé, paragraphes séparés par une ligne vide. */
export const paragraphs = (text: string) => text.trim().split(/\n\s*\n/).map((p) => `<p>${escapeHtml(p.trim()).replace(/\n/g, '<br>')}</p>`).join('');

@Injectable()
export class EmailTexts {
  constructor(private prisma: PrismaService) {}

  /** Texte modifié dans l'admin, sinon texte d'origine. */
  async get(key: EmailKey, locale: Locale | string): Promise<Required<Texts>> {
    const l = locale === 'en' ? 'en' : 'fr';
    const saved = ((await this.prisma.setting.findUnique({ where: { key: SETTING_KEY } }))?.value ?? {}) as Record<string, Record<string, Texts>>;
    const base = EMAILS[key][l] as Texts;
    const own = saved[key]?.[l] ?? {};
    const pick = (f: Field) => (typeof own[f] === 'string' && own[f]!.trim() ? own[f]! : base[f] ?? '');
    return { subject: pick('subject'), title: pick('title'), body: pick('body'), cta: pick('cta') };
  }
}
