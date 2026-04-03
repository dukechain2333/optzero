import "katex/dist/katex.min.css";
import "./globals.css";

export const metadata = {
  title: "Optimal Zero",
  description: "Ballistic zero-distance selection under a stochastic engagement-range model."
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
