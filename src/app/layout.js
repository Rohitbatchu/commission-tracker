import './globals.css';

export const metadata = {
  title: 'Commission Tracker',
  description: 'Student admission commission tracking system',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}