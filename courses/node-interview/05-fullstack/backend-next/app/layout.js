export const metadata = { title: 'Backend (Next.js API)' };

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body style={{ fontFamily: 'system-ui, sans-serif', maxWidth: 720, margin: '40px auto', padding: '0 16px' }}>
        {children}
      </body>
    </html>
  );
}
