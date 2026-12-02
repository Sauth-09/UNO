export interface OtherGameItem {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  url: string;
}

export const OTHER_GAMES: OtherGameItem[] = [
  {
    id: 'satranc',
    title: 'Satranç',
    description:
      "Online çok oyunculu satranç oyunu. UNO'da kullandığınız aynı hesap bilgilerinizi burada da kullanabilirsiniz.",
    ctaLabel: "Satranç'ı Aç",
    url: 'https://sauth-09.github.io/Satranc/',
  },
];
