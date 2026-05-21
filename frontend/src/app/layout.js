import { AuthProvider } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import "./globals.css";

export const metadata = {
  title: "Health Vault | Advanced Sovereign Ledger",
  description: "Elite health record encryption with private security architecture",
  icons: {
    icon: [
      { url: '/logo.png' }
    ],
    apple: [
      { url: '/logo.png' }
    ],
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>
          <SocketProvider>
            {children}
          </SocketProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
