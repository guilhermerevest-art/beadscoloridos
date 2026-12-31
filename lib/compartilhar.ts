import { LOJA } from "./seo";

export const linkWhatsApp = (titulo: string, url: string) => `https://wa.me/?text=${encodeURIComponent(`Olha que legal: ${titulo}, da ${LOJA}\n${url}`)}`;
export const linkFacebook = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
