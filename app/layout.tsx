import "./globals.css";

export const metadata = { title: "Mini RAG", icons: { icon: "data:," } };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
