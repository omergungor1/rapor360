import "@fontsource-variable/manrope";
import "./globals.css";
export const metadata = {
  title: "Rapor360 | Sesli Rapor Asistanı",
  description: "Ses kayıtlarından hasta raporları oluşturun.",
};
export default function Layout({ children }) {
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
