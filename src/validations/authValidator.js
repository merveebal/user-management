import { z } from 'zod';

// Tekrar kullanılacak şifre validasyon şeması
const passwordValidation = z
  .string({ required_error: "Şifre zorunludur." })
  .min(8, 'Şifre en az 8 karakter olmalıdır.')
  .regex(/^(?=.*[A-Z])/, 'Şifre en az 1 büyük harf içermelidir.')
  .regex(/(?=.*\d)/, 'Şifre en az 1 rakam içermelidir.');

// Her bir route için validasyon şemaları
export const registerSchema = z.object({
  username: z.string().min(1, 'Kullanıcı adı zorunludur.'),
  email: z.string().email('Geçerli bir e-posta adresi girin.'),
  password: passwordValidation
});

export const loginSchema = z.object({
  login: z.string().min(1, 'Email/Username gereklidir.'),
  password: z.string().min(1, 'Şifre gereklidir.')
});

export const verifyEmailSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi girin.'),
  code: z.string().min(1, 'Doğrulama kodu gereklidir.')
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi girin.')
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Geçerli bir e-posta adresi girin.'),
  code: z.string().min(1, 'Kod zorunludur.'),
  newPassword: passwordValidation
});