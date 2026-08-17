export const APP_NAME = import.meta.env.VITE_APP_NAME || "Corporate Lines Manager";
export const COMPANY_NAME = import.meta.env.VITE_COMPANY_NAME || "Mi Empresa";
export const EMAIL_DOMAIN = import.meta.env.VITE_EMAIL_DOMAIN || "empresa.com";

export const normalizeCompanyEmail = (value) => {
  const email = value?.trim() || "";
  return email && !email.includes("@") ? `${email}@${EMAIL_DOMAIN}` : email;
};
