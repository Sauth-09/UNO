export interface OtherGameItem {
  id: string;
  title: string;
  description: string;
  ctaLabel: string;
  url: string;
  icon: 'crown' | 'ship';
}

export const OTHER_GAMES: OtherGameItem[] = [
  {
    id: 'satranc',
    title: 'Satranç',
    description:
      "Online çok oyunculu satranç oyunu. UNO'da kullandığınız aynı hesap bilgilerinizi burada da kullanabilirsiniz.",
    ctaLabel: "Satranç'ı Aç",
    url: 'https://sauth-09.github.io/Satranc/',
    icon: 'crown',
  },
  {
    id: 'amiral-batti',
    title: 'Amiral Battı',
    description:
      "Online çok oyunculu deniz savaşı oyunu. UNO'da kullandığınız aynı hesap bilgilerinizi burada da kullanabilirsiniz.",
    ctaLabel: "Amiral Battı'yı Aç",
    url: 'https://sauth-09.github.io/Amiral-Batti/',
    icon: 'ship',
  },
];
