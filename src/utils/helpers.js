// src/utils/helpers.js

// Başarı mesajı
export const successMessage = (message = "Başarılı", data = {}) => ({
  status: "success",
  message,
  ...data, 
});

// Hata mesajı
export const errorMessage = (message = "Bir hata oluştu") => ({
  status: "error",
  message,
});
