import { Transform } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsISO8601, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';
import { Trim } from '../common/leads.service';
import { contentController } from './content-crud';

const EmptyToNull = () => Transform(({ value }) => (typeof value === 'string' ? value.trim() || null : value));
/** Seules les images de Cloudinary s'affichent sur le site. */
export const IMAGE = /^https:\/\/res\.cloudinary\.com\//;
const Image = () => (target: object, key: string) => {
  Matches(IMAGE, { message: 'Image non reconnue' })(target, key); MaxLength(500)(target, key); EmptyToNull()(target, key); IsOptional()(target, key);
};
const Price = () => (target: object, key: string) => {
  Max(100_000_000)(target, key); Min(0)(target, key); IsInt({ message: 'Le prix doit être un nombre entier' })(target, key);
  Transform(({ value }) => (value === '' || value === null || value === undefined ? null : Number(value)))(target, key); IsOptional()(target, key);
};

const Count = (max: number) => (target: object, key: string) => {
  Max(max)(target, key); Min(1)(target, key); IsInt({ message: 'Nombre entier attendu' })(target, key);
  Transform(({ value }) => (value === '' || value === null || value === undefined ? null : Number(value)))(target, key); IsOptional()(target, key);
};
const Day = () => (target: object, key: string) => {
  IsISO8601({ strict: true }, { message: 'Date non valable' })(target, key); Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'Date non valable' })(target, key); EmptyToNull()(target, key); IsOptional()(target, key);
};

class PublishedDto { @IsBoolean() published: boolean }
class PageDto extends PublishedDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(180) titleFr: string;
  @Trim() @IsString() @MaxLength(180) titleEn: string;
  @Trim() @IsString() @MaxLength(500) excerptFr: string;
  @Trim() @IsString() @MaxLength(500) excerptEn: string;
  @Trim() @IsString() @MaxLength(20000) bodyFr: string;
  @Trim() @IsString() @MaxLength(20000) bodyEn: string;
  @Image() coverUrl: string | null;
}
const PAGE_NEEDS = ['titleEn', 'excerptFr', 'excerptEn', 'bodyFr', 'bodyEn'];

class SectorDto extends PageDto {
  @IsString() @Matches(/^[a-z]{2,20}$/) icon: string;
  @Trim() @IsString() @MaxLength(160) shortFr: string;
  @Trim() @IsString() @MaxLength(160) shortEn: string;
}
class SolutionDto extends SectorDto {
  @Trim() @IsString() @MaxLength(200) tagsFr: string;
  @Trim() @IsString() @MaxLength(200) tagsEn: string;
  @Price() price: number | null;
  @IsBoolean() priceVisible: boolean;
}
class TrainingDto extends PageDto {
  @Trim() @IsString() @MaxLength(80) durationFr: string;
  @Trim() @IsString() @MaxLength(80) durationEn: string;
  @Price() price: number | null;
  @IsBoolean() priceVisible: boolean;
}
class LandingDto extends PageDto { @IsIn(['diagnostic', 'booking', 'whatsapp', 'contact']) action: string }
class ProgramDto extends PageDto {
  @Trim() @IsString() @MaxLength(3000) includedFr: string;
  @Trim() @IsString() @MaxLength(3000) includedEn: string;
  @Trim() @IsString() @MaxLength(3000) commitmentsFr: string;
  @Trim() @IsString() @MaxLength(3000) commitmentsEn: string;
  @Price() price: number | null;
  @Count(36) months: number | null;
  @Day() startsOn: string | null;
  @Day() endsOn: string | null;
  @Count(10_000) places: number | null;
  @IsBoolean() closed: boolean;
  @Image() image2Url: string | null;
  @Image() image3Url: string | null;
}
class CaseDto extends PageDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(160) client: string;
  @IsOptional() @EmptyToNull() @IsUrl({ protocols: ['https'], require_protocol: true }, { message: 'Le lien doit commencer par https://' }) @MaxLength(500) url: string | null;
}
class FigureDto extends PublishedDto {
  @Trim() @IsString() @MinLength(1) @MaxLength(20) value: string;
  @Trim() @IsString() @MinLength(1) @MaxLength(80) labelFr: string;
  @Trim() @IsString() @MaxLength(80) labelEn: string;
}
class TestimonialDto extends PublishedDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) author: string;
  @IsOptional() @EmptyToNull() @IsString() @MaxLength(160) roleFr: string | null;
  @IsOptional() @EmptyToNull() @IsString() @MaxLength(160) roleEn: string | null;
  @Trim() @IsString() @MinLength(2) @MaxLength(2000) quoteFr: string;
  @Trim() @IsString() @MaxLength(2000) quoteEn: string;
}
class FaqDto extends PublishedDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(300) questionFr: string;
  @Trim() @IsString() @MaxLength(300) questionEn: string;
  @Trim() @IsString() @MaxLength(5000) answerFr: string;
  @Trim() @IsString() @MaxLength(5000) answerEn: string;
}
class TeamDto extends PublishedDto {
  @Trim() @IsString() @MinLength(2) @MaxLength(120) name: string;
  @Trim() @IsString() @MinLength(2) @MaxLength(160) roleFr: string;
  @Trim() @IsString() @MaxLength(160) roleEn: string;
  @IsOptional() @EmptyToNull() @IsString() @MaxLength(2000) bioFr: string | null;
  @IsOptional() @EmptyToNull() @IsString() @MaxLength(2000) bioEn: string | null;
  @Image() photoUrl: string | null;
}

export const CONTENT_CONTROLLERS = [
  contentController({ path: 'solutions', entity: 'solution', model: 'solution', dto: SolutionDto, needs: [...PAGE_NEEDS, 'shortFr', 'shortEn'], slug: true }),
  contentController({ path: 'sectors', entity: 'secteur', model: 'sector', dto: SectorDto, needs: [...PAGE_NEEDS, 'shortFr', 'shortEn'], slug: true }),
  contentController({ path: 'trainings', entity: 'formation', model: 'training', dto: TrainingDto, needs: PAGE_NEEDS, slug: true }),
  contentController({ path: 'landings', entity: 'page de campagne', model: 'landing', dto: LandingDto, needs: PAGE_NEEDS, slug: true }),
  contentController({
    path: 'programs', entity: 'programme', model: 'program', dto: ProgramDto, needs: [...PAGE_NEEDS, 'includedFr', 'includedEn', 'commitmentsFr', 'commitmentsEn'], slug: true,
    verify: (p) => (p.startsOn && p.endsOn && String(p.endsOn) < String(p.startsOn) ? 'La date de fin doit suivre la date de début' : undefined),
  }),
  contentController({ path: 'cases', entity: 'réalisation', model: 'caseStudy', dto: CaseDto, needs: PAGE_NEEDS, slug: true }),
  contentController({ path: 'articles', entity: 'article', model: 'article', dto: PageDto, needs: PAGE_NEEDS, slug: true, dated: true }),
  contentController({ path: 'faq', entity: 'question', model: 'faqItem', dto: FaqDto, needs: ['questionEn', 'answerFr', 'answerEn'] }),
  contentController({ path: 'members', entity: 'membre de l’équipe', model: 'teamMember', dto: TeamDto, needs: ['roleEn'] }),
  contentController({ path: 'figures', entity: 'chiffre clé', model: 'keyFigure', dto: FigureDto, needs: ['labelEn'] }),
  contentController({ path: 'testimonials', entity: 'témoignage', model: 'testimonial', dto: TestimonialDto, needs: ['quoteEn'] }),
];
