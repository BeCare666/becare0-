import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail() email: string;
  @IsString() @MaxLength(200) password: string;
}
export class ForgotDto {
  @IsEmail() email: string;
}
export class ResetDto {
  @IsString() @MaxLength(200) token: string;
  // bcrypt ignore tout ce qui dépasse 72 octets.
  @IsString() @MinLength(12, { message: 'Le mot de passe doit faire au moins 12 caractères' }) @MaxLength(72) password: string;
}
